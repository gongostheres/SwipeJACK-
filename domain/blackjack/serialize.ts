import { z } from "zod";
import { RoundContext, RoundOutcome, RoundState } from "./types";

const cardSchema = z.object({
  suit: z.enum(["HEARTS", "DIAMONDS", "CLUBS", "SPADES"]),
  rank: z.enum(["A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"]),
});

const roundStateSchema = z.enum([
  "IDLE",
  "DEALING",
  "PLAYER_TURN",
  "DEALER_TURN",
  "ROUND_RESOLVED",
]);

const roundOutcomeSchema = z.enum(["PLAYER_WIN", "DEALER_WIN", "PUSH", "PLAYER_BLACKJACK"]);

const roundContextSchema = z.object({
  state: roundStateSchema,
  balance: z.number().int().nonnegative(),
  balanceBefore: z.number().int().nonnegative(),
  currentBet: z.number().int().positive(),
  playerCards: z.array(cardSchema),
  dealerCards: z.array(cardSchema),
  deck: z.array(cardSchema),
  canDouble: z.boolean(),
  outcome: roundOutcomeSchema.optional(),
});

export function serializeRoundContext(round: RoundContext): RoundContext {
  if (round.outcome) {
    return round;
  }

  const rest = { ...round };
  delete rest.outcome;
  return rest;
}

export function deserializeRoundContext(value: unknown): RoundContext {
  return roundContextSchema.parse(value);
}

export function parseRoundState(value: string): RoundState {
  return roundStateSchema.parse(value);
}

export function parseRoundOutcome(value: string): RoundOutcome {
  return roundOutcomeSchema.parse(value);
}
