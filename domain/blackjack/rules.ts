import { Card, HandScore, RANKS, SUITS } from "./types";

export function createDeck(): Card[] {
  const deck: Card[] = [];

  for (const suit of SUITS) {
    for (const rank of RANKS) {
      deck.push({ suit, rank });
    }
  }

  return deck;
}

export function shuffleDeck(deck: Card[], random: () => number = Math.random): Card[] {
  const nextDeck = [...deck];

  for (let i = nextDeck.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    const temp = nextDeck[i];
    nextDeck[i] = nextDeck[j];
    nextDeck[j] = temp;
  }

  return nextDeck;
}

export function drawCard(deck: Card[]): { card: Card; deck: Card[] } {
  if (deck.length === 0) {
    throw new Error("Deck is empty");
  }

  const [card, ...rest] = deck;
  return { card, deck: rest };
}

export function rankValue(rank: Card["rank"]): number {
  if (rank === "A") {
    return 11;
  }

  if (rank === "K" || rank === "Q" || rank === "J") {
    return 10;
  }

  return Number(rank);
}

export function scoreHand(cards: Card[]): HandScore {
  let total = 0;
  let aces = 0;

  for (const card of cards) {
    if (card.rank === "A") {
      aces += 1;
      continue;
    }

    total += rankValue(card.rank);
  }

  total += aces;

  const isSoft = aces > 0 && total + 10 <= 21;
  if (isSoft) {
    total += 10;
  }

  return {
    total,
    isSoft,
  };
}

export function isBust(cards: Card[]): boolean {
  return scoreHand(cards).total > 21;
}

export function isBlackjack(cards: Card[]): boolean {
  return cards.length === 2 && scoreHand(cards).total === 21;
}
