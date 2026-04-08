import { playDealerTurn } from "./dealer";
import { payoutForOutcome, resolveOutcome, resultBannerForOutcome } from "./payouts";
import { createDeck, drawCard, isBlackjack, isBust, scoreHand, shuffleDeck } from "./rules";
import { GameSnapshot, RoundAction, RoundContext, RoundEvent, TransitionResult } from "./types";

type EngineErrorCode = "INVALID_BET" | "INVALID_STATE" | "INSUFFICIENT_BALANCE";

export class EngineError extends Error {
  constructor(
    readonly code: EngineErrorCode,
    message: string,
  ) {
    super(message);
    this.name = "EngineError";
  }
}

export function startRound(input: {
  balance: number;
  bet: number;
  random?: () => number;
  shuffle?: boolean;
}): TransitionResult {
  const { balance, bet, random, shuffle = true } = input;

  if (!Number.isInteger(bet) || bet <= 0) {
    throw new EngineError("INVALID_BET", "Ставка должна быть положительным целым числом");
  }

  if (bet > balance) {
    throw new EngineError("INSUFFICIENT_BALANCE", "Недостаточно баланса для этой ставки");
  }

  let deck = createDeck();
  if (shuffle) {
    deck = shuffleDeck(deck, random);
  }

  const playerCards = [];
  const dealerCards = [];

  const firstPlayer = drawCard(deck);
  playerCards.push(firstPlayer.card);
  deck = firstPlayer.deck;

  const firstDealer = drawCard(deck);
  dealerCards.push(firstDealer.card);
  deck = firstDealer.deck;

  const secondPlayer = drawCard(deck);
  playerCards.push(secondPlayer.card);
  deck = secondPlayer.deck;

  const secondDealer = drawCard(deck);
  dealerCards.push(secondDealer.card);
  deck = secondDealer.deck;

  const events: RoundEvent[] = [
    {
      type: "ROUND_STARTED",
      payload: {
        bet,
        playerCards,
        dealerCards: [dealerCards[0]],
      },
    },
  ];

  const playerBlackjack = isBlackjack(playerCards);
  const dealerBlackjack = isBlackjack(dealerCards);
  const balanceAfterBet = balance - bet;

  if (playerBlackjack || dealerBlackjack) {
    const outcome = resolveOutcome(playerCards, dealerCards);
    const payout = payoutForOutcome(outcome, bet);
    const nextBalance = balanceAfterBet + payout;

    events.push({ type: "DEALER_REVEAL", payload: {} });
    events.push({
      type: "ROUND_SETTLED",
      payload: {
        outcome,
        payout,
        balanceAfter: nextBalance,
      },
    });

    return {
      round: {
        state: "ROUND_RESOLVED",
        balance: nextBalance,
        balanceBefore: balance,
        currentBet: bet,
        playerCards,
        dealerCards,
        deck,
        canDouble: false,
        outcome,
      },
      events,
    };
  }

  return {
    round: {
      state: "PLAYER_TURN",
      balance: balanceAfterBet,
      balanceBefore: balance,
      currentBet: bet,
      playerCards,
      dealerCards,
      deck,
      canDouble: true,
    },
    events,
  };
}

export function applyHit(round: RoundContext): TransitionResult {
  assertPlayerTurn(round);

  const hit = drawCard(round.deck);
  const playerCards = [...round.playerCards, hit.card];

  const events: RoundEvent[] = [
    {
      type: "PLAYER_HIT",
      payload: {
        card: hit.card,
      },
    },
  ];

  if (isBust(playerCards)) {
    return settleRound(
      {
        ...round,
        state: "ROUND_RESOLVED",
        playerCards,
        deck: hit.deck,
        canDouble: false,
        outcome: "DEALER_WIN",
      },
      events,
      false,
    );
  }

  return {
    round: {
      ...round,
      state: "PLAYER_TURN",
      playerCards,
      deck: hit.deck,
      canDouble: false,
    },
    events,
  };
}

export function applyStand(round: RoundContext): TransitionResult {
  assertPlayerTurn(round);

  const events: RoundEvent[] = [{ type: "PLAYER_STAND", payload: {} }];
  return settleRound(
    {
      ...round,
      state: "DEALER_TURN",
      canDouble: false,
    },
    events,
    true,
  );
}

export function applyDouble(round: RoundContext): TransitionResult {
  assertPlayerTurn(round);

  if (!round.canDouble || round.playerCards.length !== 2) {
    throw new EngineError("INVALID_STATE", "Удвоение недоступно в текущем состоянии раунда");
  }

  if (round.balance < round.currentBet) {
    throw new EngineError("INSUFFICIENT_BALANCE", "Недостаточно баланса для удвоения");
  }

  const doubledBet = round.currentBet * 2;
  const updatedBalance = round.balance - round.currentBet;

  const draw = drawCard(round.deck);
  const playerCards = [...round.playerCards, draw.card];

  const events: RoundEvent[] = [
    {
      type: "PLAYER_DOUBLE",
      payload: {
        card: draw.card,
      },
    },
  ];

  if (isBust(playerCards)) {
    return settleRound(
      {
        ...round,
        state: "ROUND_RESOLVED",
        currentBet: doubledBet,
        balance: updatedBalance,
        playerCards,
        deck: draw.deck,
        canDouble: false,
        outcome: "DEALER_WIN",
      },
      events,
      false,
    );
  }

  return settleRound(
    {
      ...round,
      state: "DEALER_TURN",
      currentBet: doubledBet,
      balance: updatedBalance,
      playerCards,
      deck: draw.deck,
      canDouble: false,
    },
    events,
    true,
  );
}

export function applyAction(round: RoundContext, action: RoundAction): TransitionResult {
  switch (action) {
    case "hit":
      return applyHit(round);
    case "stand":
      return applyStand(round);
    case "double":
      return applyDouble(round);
    default: {
      const exhaustiveCheck: never = action;
      return exhaustiveCheck;
    }
  }
}

export function allowedActions(round: RoundContext): RoundAction[] {
  if (round.state !== "PLAYER_TURN") {
    return [];
  }

  const actions: RoundAction[] = ["hit", "stand"];

  if (round.canDouble && round.playerCards.length === 2 && round.balance >= round.currentBet) {
    actions.push("double");
  }

  return actions;
}

export function toGameSnapshot(round: RoundContext, roundId: string): GameSnapshot {
  const isResolved = round.state === "ROUND_RESOLVED";
  const dealerVisibleCards = isResolved ? round.dealerCards : [round.dealerCards[0]];
  const dealerScoreVisible = scoreHand(dealerVisibleCards).total;

  return {
    roundId,
    state: round.state,
    balance: round.balance,
    currentBet: round.currentBet,
    playerCards: round.playerCards,
    dealerCards: isResolved ? round.dealerCards : dealerVisibleCards,
    playerScore: scoreHand(round.playerCards).total,
    dealerScoreVisible,
    dealerScoreFinal: isResolved ? scoreHand(round.dealerCards).total : undefined,
    canDouble: allowedActions(round).includes("double"),
    allowedActions: allowedActions(round),
    outcome: round.outcome,
    resultBanner: round.outcome ? resultBannerForOutcome(round.outcome) : undefined,
  };
}

function assertPlayerTurn(round: RoundContext): void {
  if (round.state !== "PLAYER_TURN") {
    throw new EngineError("INVALID_STATE", "Действие игрока недоступно в текущем состоянии");
  }
}

function settleRound(
  round: RoundContext,
  previousEvents: RoundEvent[],
  runDealer: boolean,
): TransitionResult {
  const events = [...previousEvents];
  let nextRound = { ...round };

  if (runDealer) {
    const dealerTurn = playDealerTurn(nextRound.dealerCards, nextRound.deck);
    nextRound = {
      ...nextRound,
      dealerCards: dealerTurn.dealerCards,
      deck: dealerTurn.deck,
    };
    events.push(...dealerTurn.events);
  } else {
    events.push({ type: "DEALER_REVEAL", payload: {} });
  }

  const outcome = nextRound.outcome ?? resolveOutcome(nextRound.playerCards, nextRound.dealerCards);
  const payout = payoutForOutcome(outcome, nextRound.currentBet);
  const balanceAfter = nextRound.balance + payout;

  events.push({
    type: "ROUND_SETTLED",
    payload: {
      outcome,
      payout,
      balanceAfter,
    },
  });

  return {
    round: {
      ...nextRound,
      state: "ROUND_RESOLVED",
      outcome,
      canDouble: false,
      balance: balanceAfter,
    },
    events,
  };
}
