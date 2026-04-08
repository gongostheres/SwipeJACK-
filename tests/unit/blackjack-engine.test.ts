import { describe, expect, it } from "vitest";
import {
  EngineError,
  RoundContext,
  allowedActions,
  applyAction,
  applyDouble,
  applyHit,
  applyStand,
  dealerShouldHit,
  isBlackjack,
  payoutForOutcome,
  resolveOutcome,
  scoreHand,
} from "@/domain/blackjack";

describe("scoreHand", () => {
  it("scores single ace as 11 when safe", () => {
    const score = scoreHand([
      { rank: "A", suit: "SPADES" },
      { rank: "9", suit: "HEARTS" },
    ]);

    expect(score.total).toBe(20);
    expect(score.isSoft).toBe(true);
  });

  it("handles multiple aces correctly", () => {
    const soft21 = scoreHand([
      { rank: "A", suit: "SPADES" },
      { rank: "A", suit: "HEARTS" },
      { rank: "9", suit: "DIAMONDS" },
    ]);

    const hard12 = scoreHand([
      { rank: "A", suit: "SPADES" },
      { rank: "A", suit: "HEARTS" },
      { rank: "A", suit: "CLUBS" },
      { rank: "9", suit: "DIAMONDS" },
    ]);

    expect(soft21.total).toBe(21);
    expect(soft21.isSoft).toBe(true);
    expect(hard12.total).toBe(12);
    expect(hard12.isSoft).toBe(false);
  });
});

describe("rules and payouts", () => {
  it("recognizes blackjack only on first two cards", () => {
    expect(
      isBlackjack([
        { rank: "A", suit: "SPADES" },
        { rank: "K", suit: "HEARTS" },
      ]),
    ).toBe(true);

    expect(
      isBlackjack([
        { rank: "7", suit: "SPADES" },
        { rank: "7", suit: "HEARTS" },
        { rank: "7", suit: "CLUBS" },
      ]),
    ).toBe(false);
  });

  it("resolves blackjack and push outcomes", () => {
    const playerBlackjack = resolveOutcome(
      [
        { rank: "A", suit: "SPADES" },
        { rank: "K", suit: "CLUBS" },
      ],
      [
        { rank: "10", suit: "DIAMONDS" },
        { rank: "9", suit: "HEARTS" },
      ],
    );

    const pushBlackjack = resolveOutcome(
      [
        { rank: "A", suit: "SPADES" },
        { rank: "K", suit: "CLUBS" },
      ],
      [
        { rank: "A", suit: "HEARTS" },
        { rank: "Q", suit: "DIAMONDS" },
      ],
    );

    expect(playerBlackjack).toBe("PLAYER_BLACKJACK");
    expect(pushBlackjack).toBe("PUSH");
  });

  it("follows payout table", () => {
    expect(payoutForOutcome("PLAYER_WIN", 20)).toBe(40);
    expect(payoutForOutcome("PUSH", 20)).toBe(20);
    expect(payoutForOutcome("DEALER_WIN", 20)).toBe(0);
    expect(payoutForOutcome("PLAYER_BLACKJACK", 20)).toBe(50);
  });

  it("dealer stands on soft 17 by S17", () => {
    expect(
      dealerShouldHit([
        { rank: "A", suit: "HEARTS" },
        { rank: "6", suit: "SPADES" },
      ]),
    ).toBe(false);
  });
});

describe("state transitions", () => {
  it("disables double after hit", () => {
    const round: RoundContext = {
      state: "PLAYER_TURN",
      balance: 80,
      balanceBefore: 100,
      currentBet: 20,
      playerCards: [
        { rank: "8", suit: "SPADES" },
        { rank: "4", suit: "HEARTS" },
      ],
      dealerCards: [
        { rank: "10", suit: "CLUBS" },
        { rank: "7", suit: "DIAMONDS" },
      ],
      deck: [{ rank: "2", suit: "HEARTS" }],
      canDouble: true,
    };

    const result = applyHit(round);
    expect(result.round.state).toBe("PLAYER_TURN");
    expect(result.round.canDouble).toBe(false);
    expect(allowedActions(result.round)).toEqual(["hit", "stand"]);
  });

  it("resolves double with bust and updates bet", () => {
    const round: RoundContext = {
      state: "PLAYER_TURN",
      balance: 100,
      balanceBefore: 120,
      currentBet: 20,
      playerCards: [
        { rank: "10", suit: "SPADES" },
        { rank: "9", suit: "HEARTS" },
      ],
      dealerCards: [
        { rank: "5", suit: "CLUBS" },
        { rank: "10", suit: "DIAMONDS" },
      ],
      deck: [{ rank: "K", suit: "HEARTS" }],
      canDouble: true,
    };

    const result = applyDouble(round);
    expect(result.round.state).toBe("ROUND_RESOLVED");
    expect(result.round.currentBet).toBe(40);
    expect(result.round.balance).toBe(80);
    expect(result.round.outcome).toBe("DEALER_WIN");
  });

  it("throws on invalid double", () => {
    const round: RoundContext = {
      state: "PLAYER_TURN",
      balance: 50,
      balanceBefore: 100,
      currentBet: 20,
      playerCards: [
        { rank: "5", suit: "SPADES" },
        { rank: "5", suit: "HEARTS" },
        { rank: "2", suit: "CLUBS" },
      ],
      dealerCards: [
        { rank: "9", suit: "DIAMONDS" },
        { rank: "7", suit: "HEARTS" },
      ],
      deck: [{ rank: "10", suit: "SPADES" }],
      canDouble: false,
    };

    expect(() => applyDouble(round)).toThrowError(EngineError);
  });

  it("plays dealer turn during stand and settles push", () => {
    const round: RoundContext = {
      state: "PLAYER_TURN",
      balance: 80,
      balanceBefore: 100,
      currentBet: 20,
      playerCards: [
        { rank: "10", suit: "SPADES" },
        { rank: "7", suit: "HEARTS" },
      ],
      dealerCards: [
        { rank: "9", suit: "DIAMONDS" },
        { rank: "6", suit: "CLUBS" },
      ],
      deck: [
        { rank: "2", suit: "SPADES" },
        { rank: "10", suit: "HEARTS" },
      ],
      canDouble: false,
    };

    const result = applyStand(round);
    expect(result.round.state).toBe("ROUND_RESOLVED");
    expect(result.round.outcome).toBe("PUSH");
    expect(result.round.balance).toBe(100);
    expect(result.round.dealerCards.length).toBe(3);
  });

  it("rejects actions after resolve", () => {
    const round: RoundContext = {
      state: "ROUND_RESOLVED",
      balance: 100,
      balanceBefore: 100,
      currentBet: 20,
      playerCards: [
        { rank: "10", suit: "SPADES" },
        { rank: "8", suit: "HEARTS" },
      ],
      dealerCards: [
        { rank: "10", suit: "DIAMONDS" },
        { rank: "9", suit: "CLUBS" },
      ],
      deck: [],
      canDouble: false,
      outcome: "DEALER_WIN",
    };

    expect(() => applyAction(round, "hit")).toThrowError(EngineError);
  });
});
