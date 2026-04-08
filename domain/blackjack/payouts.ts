import { isBlackjack, isBust, scoreHand } from "./rules";
import { Card, RoundOutcome } from "./types";

export function resolveOutcome(playerCards: Card[], dealerCards: Card[]): RoundOutcome {
  const playerBust = isBust(playerCards);
  const dealerBust = isBust(dealerCards);
  const playerBlackjack = isBlackjack(playerCards);
  const dealerBlackjack = isBlackjack(dealerCards);

  if (playerBust) {
    return "DEALER_WIN";
  }

  if (dealerBust) {
    return "PLAYER_WIN";
  }

  if (playerBlackjack && dealerBlackjack) {
    return "PUSH";
  }

  if (playerBlackjack) {
    return "PLAYER_BLACKJACK";
  }

  if (dealerBlackjack) {
    return "DEALER_WIN";
  }

  const playerScore = scoreHand(playerCards).total;
  const dealerScore = scoreHand(dealerCards).total;

  if (playerScore > dealerScore) {
    return "PLAYER_WIN";
  }

  if (dealerScore > playerScore) {
    return "DEALER_WIN";
  }

  return "PUSH";
}

export function payoutForOutcome(outcome: RoundOutcome, bet: number): number {
  switch (outcome) {
    case "PLAYER_WIN":
      return bet * 2;
    case "PUSH":
      return bet;
    case "PLAYER_BLACKJACK":
      return Math.floor((bet * 5) / 2);
    case "DEALER_WIN":
      return 0;
    default: {
      const exhaustiveCheck: never = outcome;
      return exhaustiveCheck;
    }
  }
}

export function resultBannerForOutcome(outcome: RoundOutcome): string {
  switch (outcome) {
    case "PLAYER_WIN":
      return "Победа";
    case "DEALER_WIN":
      return "Поражение";
    case "PUSH":
      return "Ничья";
    case "PLAYER_BLACKJACK":
      return "Блэкджек";
    default: {
      const exhaustiveCheck: never = outcome;
      return exhaustiveCheck;
    }
  }
}
