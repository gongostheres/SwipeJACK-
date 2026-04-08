import { z } from "zod";

export const startRoundSchema = z.object({
  bet: z.number().int().positive(),
  matchId: z.string().min(1).optional(),
});

export const roundActionSchema = z.object({
  roundId: z.string().min(1),
});

export const resetSessionSchema = z.object({
  confirm: z.literal(true).optional(),
});

export const swipeSchema = z.object({
  toUserId: z.string().min(1),
  liked: z.boolean(),
});

export const chatMessageSchema = z.object({
  matchId: z.string().min(1),
  text: z.string().min(1),
});
