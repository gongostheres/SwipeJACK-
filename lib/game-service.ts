import type { Prisma, PrismaClient } from "@prisma/client";
import { ZodError } from "zod";
import { getDb } from "./db";
import { RateLimitError } from "./rate-limit";
import { ApiError } from "./api-error";
import {
  EngineError,
  GameSnapshot,
  RoundAction,
  RoundContext,
  applyAction,
  deserializeRoundContext,
  serializeRoundContext,
  startRound,
  toGameSnapshot,
} from "@/domain/blackjack";

const STARTING_BALANCE = 1000;

interface QueryClient {
  round: PrismaClient["round"];
  roundEvent: PrismaClient["roundEvent"];
  roundSnapshot: PrismaClient["roundSnapshot"];
  playerSession: PrismaClient["playerSession"];
  game: PrismaClient["game"];
  match: PrismaClient["match"];
  swipe: PrismaClient["swipe"];
  message: PrismaClient["message"];
}

type TxClient = QueryClient;

interface RoundWithSnapshot {
  id: string;
  sessionId: string;
  gameId: string | null;
  state: string;
  bet: number;
  outcome: string | null;
  balanceBefore: number;
  balanceAfter: number | null;
  createdAt: Date;
  updatedAt: Date;
  snapshots: Array<{ snapshotJson: Prisma.JsonValue }>;
}

export interface RoundApiPayload {
  round: GameSnapshot;
  session: {
    balance: number;
    streak: number;
    bestStreak: number;
  };
}

export async function startRoundForSession(
  sessionId: string,
  bet: number,
  matchId?: string,
): Promise<RoundApiPayload> {
  const db = getDb();
  return db.$transaction(async (tx) => {
    const session = await tx.playerSession.findUnique({ where: { id: sessionId } });
    if (!session) {
      throw new ApiError(401, "Сессия не найдена");
    }

    const activeRound = await findActiveRound(tx, sessionId);
    if (activeRound) {
      throw new ApiError(409, "У тебя уже есть активный раунд");
    }

    const linkedGame = matchId ? await assertGameForMatch(tx, sessionId, matchId) : null;

    const deterministicDeck = process.env.SWIPEJACK_FIXED_SHUFFLE === "true";
    const transition = handleEngineError(() =>
      startRound({
        balance: session.balance,
        bet,
        shuffle: !deterministicDeck,
      }),
    );

    const roundRecord = await tx.round.create({
      data: {
        sessionId,
        gameId: linkedGame?.id,
        state: transition.round.state,
        bet: transition.round.currentBet,
        balanceBefore: transition.round.balanceBefore,
        balanceAfter: transition.round.state === "ROUND_RESOLVED" ? transition.round.balance : null,
        outcome: transition.round.outcome ?? null,
      },
    });

    if (linkedGame) {
      await tx.game.update({
        where: { id: linkedGame.id },
        data: {
          state: transition.round.state === "ROUND_RESOLVED" ? "FINISHED" : "ACTIVE",
        },
      });

      if (transition.round.state === "ROUND_RESOLVED") {
        await tx.match.update({
          where: { id: linkedGame.matchId },
          data: { status: "COMPLETED" },
        });
      }
    }

    await createEvents(tx, roundRecord.id, transition.events);
    await tx.roundSnapshot.create({
      data: {
        roundId: roundRecord.id,
        snapshotJson: serializeRoundContext(transition.round) as unknown as Prisma.InputJsonValue,
      },
    });

    const nextSession = await updateSessionFromRound(tx, sessionId, session.streak, session.bestStreak, transition.round);

    return {
      round: toGameSnapshot(transition.round, roundRecord.id),
      session: {
        balance: nextSession.balance,
        streak: nextSession.streak,
        bestStreak: nextSession.bestStreak,
      },
    };
  });
}

export async function applyActionForSession(
  sessionId: string,
  roundId: string,
  action: RoundAction,
): Promise<RoundApiPayload> {
  const db = getDb();
  return db.$transaction(async (tx) => {
    const session = await tx.playerSession.findUnique({ where: { id: sessionId } });
    if (!session) {
      throw new ApiError(401, "Сессия не найдена");
    }

    const round = await tx.round.findFirst({
      where: {
        id: roundId,
        sessionId,
      },
      include: {
        snapshots: {
          orderBy: { createdAt: "desc" },
          take: 1,
        },
      },
    });

    if (!round) {
      throw new ApiError(403, "Раунд не принадлежит текущей сессии");
    }

    if (round.state === "ROUND_RESOLVED") {
      throw new ApiError(409, "Раунд уже завершен");
    }

    if (!round.snapshots[0]) {
      throw new ApiError(500, "Не найден снимок состояния раунда");
    }

    const snapshot = deserializeRoundContext(round.snapshots[0].snapshotJson);
    const transition = handleEngineError(() => applyAction(snapshot, action));

    await tx.round.update({
      where: { id: round.id },
      data: {
        state: transition.round.state,
        bet: transition.round.currentBet,
        balanceAfter: transition.round.state === "ROUND_RESOLVED" ? transition.round.balance : null,
        outcome: transition.round.outcome ?? null,
      },
    });

    if (round.gameId && transition.round.state === "ROUND_RESOLVED") {
      await tx.game.update({
        where: { id: round.gameId },
        data: { state: "FINISHED" },
      });

      const game = await tx.game.findUnique({
        where: { id: round.gameId },
        select: { matchId: true },
      });

      if (game) {
        await tx.match.update({
          where: { id: game.matchId },
          data: { status: "COMPLETED" },
        });
      }
    }

    await createEvents(tx, round.id, transition.events);
    await tx.roundSnapshot.create({
      data: {
        roundId: round.id,
        snapshotJson: serializeRoundContext(transition.round) as unknown as Prisma.InputJsonValue,
      },
    });

    const nextSession = await updateSessionFromRound(tx, sessionId, session.streak, session.bestStreak, transition.round);

    return {
      round: toGameSnapshot(transition.round, round.id),
      session: {
        balance: nextSession.balance,
        streak: nextSession.streak,
        bestStreak: nextSession.bestStreak,
      },
    };
  });
}

export async function historyForSession(sessionId: string) {
  const db = getDb();
  const session = await db.playerSession.findUnique({ where: { id: sessionId } });
  if (!session) {
    throw new ApiError(401, "Сессия не найдена");
  }

  const [history, resolvedRounds, activeRound] = await Promise.all([
    db.round.findMany({
      where: { sessionId },
      orderBy: { createdAt: "desc" },
      take: 20,
      select: {
        id: true,
        bet: true,
        outcome: true,
        balanceBefore: true,
        balanceAfter: true,
        createdAt: true,
      },
    }),
    db.round.findMany({
      where: {
        sessionId,
        state: "ROUND_RESOLVED",
      },
      select: {
        outcome: true,
      },
    }),
    findActiveRound(db, sessionId),
  ]);

  const wins = resolvedRounds.filter(
    (round) => round.outcome === "PLAYER_WIN" || round.outcome === "PLAYER_BLACKJACK",
  ).length;
  const losses = resolvedRounds.filter((round) => round.outcome === "DEALER_WIN").length;
  const pushes = resolvedRounds.filter((round) => round.outcome === "PUSH").length;

  return {
    history: history.map((round) => ({
      ...round,
      outcome: round.outcome,
      createdAt: round.createdAt.toISOString(),
    })),
    stats: {
      played: resolvedRounds.length,
      wins,
      losses,
      pushes,
      bank: session.balance,
      streak: session.streak,
      bestStreak: session.bestStreak,
    },
    activeRound: activeRound ? toGameSnapshot(deserializeActiveRound(activeRound), activeRound.id) : null,
  };
}

export async function resetSessionProgress(sessionId: string) {
  const db = getDb();
  return db.$transaction(async (tx) => {
    await tx.round.deleteMany({
      where: {
        sessionId,
      },
    });

    await tx.swipe.deleteMany({
      where: {
        OR: [{ fromUser: sessionId }, { toUser: sessionId }],
      },
    });

    const relatedMatches = await tx.match.findMany({
      where: {
        OR: [{ userA: sessionId }, { userB: sessionId }],
      },
      select: { id: true },
    });
    const matchIds = relatedMatches.map((match) => match.id);

    await tx.message.deleteMany({
      where: {
        OR: [{ senderId: sessionId }, { matchId: { in: matchIds } }],
      },
    });

    await tx.match.deleteMany({
      where: {
        id: { in: matchIds },
      },
    });

    const session = await tx.playerSession.update({
      where: {
        id: sessionId,
      },
      data: {
        balance: STARTING_BALANCE,
        streak: 0,
        bestStreak: 0,
      },
      select: {
        balance: true,
        streak: true,
        bestStreak: true,
      },
    });

    return session;
  });
}

export function mapApiError(error: unknown): ApiError {
  if (error instanceof ApiError) {
    return error;
  }

  if (error instanceof ZodError) {
    return new ApiError(400, "Некорректный payload запроса");
  }

  if (error instanceof RateLimitError) {
    return new ApiError(429, error.message);
  }

  if (error instanceof EngineError) {
    switch (error.code) {
      case "INVALID_BET":
        return new ApiError(400, error.message);
      case "INVALID_STATE":
        return new ApiError(409, error.message);
      case "INSUFFICIENT_BALANCE":
        return new ApiError(422, error.message);
      default:
        return new ApiError(500, "Неожиданная ошибка игрового движка");
    }
  }

  if (error instanceof Error) {
    return new ApiError(500, error.message);
  }

  return new ApiError(500, "Непредвиденная ошибка");
}

function deserializeActiveRound(round: RoundWithSnapshot): RoundContext {
  const latest = round.snapshots[0];
  if (!latest) {
    throw new ApiError(500, "Не найден снимок состояния раунда");
  }

  return deserializeRoundContext(latest.snapshotJson);
}

async function findActiveRound(tx: TxClient, sessionId: string): Promise<RoundWithSnapshot | null> {
  const round = await tx.round.findFirst({
    where: {
      sessionId,
      state: {
        not: "ROUND_RESOLVED",
      },
    },
    include: {
      snapshots: {
        orderBy: { createdAt: "desc" },
        take: 1,
      },
    },
    orderBy: { createdAt: "desc" },
  });

  if (!round) {
    return null;
  }

  return {
    id: round.id,
    sessionId: round.sessionId,
    gameId: round.gameId,
    state: round.state,
    bet: round.bet,
    outcome: round.outcome,
    balanceBefore: round.balanceBefore,
    balanceAfter: round.balanceAfter,
    createdAt: round.createdAt,
    updatedAt: round.updatedAt,
    snapshots: round.snapshots,
  };
}

async function assertGameForMatch(tx: TxClient, sessionId: string, matchId: string) {
  const match = await tx.match.findFirst({
    where: {
      id: matchId,
      status: "ACTIVE",
      OR: [{ userA: sessionId }, { userB: sessionId }],
    },
    include: {
      game: true,
    },
  });

  if (!match || !match.game) {
    throw new ApiError(403, "Матч недоступен для текущей сессии");
  }

  return {
    id: match.game.id,
    matchId: match.id,
  };
}

async function createEvents(tx: TxClient, roundId: string, events: Array<{ type: string; payload: Record<string, unknown> }>) {
  if (events.length === 0) {
    return;
  }

  await tx.roundEvent.createMany({
    data: events.map((event) => ({
      roundId,
      type: event.type,
      payloadJson: event.payload as Prisma.InputJsonValue,
    })),
  });
}

async function updateSessionFromRound(
  tx: TxClient,
  sessionId: string,
  currentStreak: number,
  bestStreak: number,
  round: RoundContext,
) {
  const nextStreak = round.state === "ROUND_RESOLVED" ? computeNextStreak(currentStreak, round.outcome) : currentStreak;

  return tx.playerSession.update({
    where: { id: sessionId },
    data: {
      balance: round.balance,
      streak: nextStreak,
      bestStreak: nextStreak > bestStreak ? nextStreak : bestStreak,
    },
    select: {
      balance: true,
      streak: true,
      bestStreak: true,
    },
  });
}

function computeNextStreak(currentStreak: number, outcome?: string): number {
  if (!outcome) {
    return currentStreak;
  }

  if (outcome === "PLAYER_WIN" || outcome === "PLAYER_BLACKJACK") {
    return currentStreak + 1;
  }

  if (outcome === "DEALER_WIN") {
    return 0;
  }

  return currentStreak;
}

function handleEngineError<T>(fn: () => T): T {
  try {
    return fn();
  } catch (error) {
    if (error instanceof EngineError) {
      throw error;
    }

    throw new ApiError(500, error instanceof Error ? error.message : "Непредвиденный сбой при выполнении движка");
  }
}
