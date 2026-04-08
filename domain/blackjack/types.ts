export const SUITS = ["HEARTS", "DIAMONDS", "CLUBS", "SPADES"] as const;
export const RANKS = [
  "A",
  "2",
  "3",
  "4",
  "5",
  "6",
  "7",
  "8",
  "9",
  "10",
  "J",
  "Q",
  "K",
] as const;

export type Suit = (typeof SUITS)[number];
export type Rank = (typeof RANKS)[number];

export interface Card {
  suit: Suit;
  rank: Rank;
}

export type RoundState =
  | "IDLE"
  | "DEALING"
  | "PLAYER_TURN"
  | "DEALER_TURN"
  | "ROUND_RESOLVED";

export type RoundOutcome =
  | "PLAYER_WIN"
  | "DEALER_WIN"
  | "PUSH"
  | "PLAYER_BLACKJACK";

export type RoundAction = "hit" | "stand" | "double";

export type RoundEventType =
  | "ROUND_STARTED"
  | "PLAYER_HIT"
  | "PLAYER_STAND"
  | "PLAYER_DOUBLE"
  | "DEALER_REVEAL"
  | "DEALER_HIT"
  | "ROUND_SETTLED";

export interface RoundEvent {
  type: RoundEventType;
  payload: Record<string, unknown>;
}

export interface HandScore {
  total: number;
  isSoft: boolean;
}

export interface RoundContext {
  state: RoundState;
  balance: number;
  balanceBefore: number;
  currentBet: number;
  playerCards: Card[];
  dealerCards: Card[];
  deck: Card[];
  canDouble: boolean;
  outcome?: RoundOutcome;
}

export interface TransitionResult {
  round: RoundContext;
  events: RoundEvent[];
}

export interface GameSnapshot {
  roundId: string;
  state: RoundState;
  balance: number;
  currentBet: number;
  playerCards: Card[];
  dealerCards: Card[];
  playerScore: number;
  dealerScoreVisible: number;
  dealerScoreFinal?: number;
  canDouble: boolean;
  allowedActions: RoundAction[];
  outcome?: RoundOutcome;
  resultBanner?: string;
}
