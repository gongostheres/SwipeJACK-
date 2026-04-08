import { drawCard, scoreHand } from "./rules";
import { Card, RoundEvent } from "./types";

export function dealerShouldHit(cards: Card[]): boolean {
  const score = scoreHand(cards);
  return score.total < 17;
}

export function playDealerTurn(
  dealerCards: Card[],
  deck: Card[],
): { dealerCards: Card[]; deck: Card[]; events: RoundEvent[] } {
  const events: RoundEvent[] = [{ type: "DEALER_REVEAL", payload: {} }];
  const nextDealerCards = [...dealerCards];
  let nextDeck = [...deck];

  while (dealerShouldHit(nextDealerCards)) {
    const drawn = drawCard(nextDeck);
    nextDealerCards.push(drawn.card);
    nextDeck = drawn.deck;

    events.push({
      type: "DEALER_HIT",
      payload: { card: drawn.card },
    });
  }

  return {
    dealerCards: nextDealerCards,
    deck: nextDeck,
    events,
  };
}
