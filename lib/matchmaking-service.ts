import type { PrismaClient } from "@prisma/client";
import { buildPair } from "@/domain/matchmaking";
import { ApiError } from "@/lib/api-error";
import { getDb } from "@/lib/db";

const BOT_PRESETS = [
  {
    cookieToken: "bot-ace-01",
    nickname: "Mila",
    style: "Aggressive doubles",
    bio: "Pushes pressure when dealer shows a weak up-card.",
  },
  {
    cookieToken: "bot-ace-02",
    nickname: "Nora",
    style: "Table control",
    bio: "Likes calm tempo and disciplined stands.",
  },
  {
    cookieToken: "bot-ace-03",
    nickname: "Vera",
    style: "Risk and momentum",
    bio: "Chains fast hits when the count feels hot.",
  },
  {
    cookieToken: "bot-ace-04",
    nickname: "Lina",
    style: "Patient grinder",
    bio: "Prefers small bets and long streaks.",
  },
] as const;

type DbTx = Omit<
  PrismaClient,
  "$connect" | "$disconnect" | "$on" | "$transaction" | "$use" | "$extends"
>;

export interface SwipeCandidate {
  id: string;
  nickname: string;
  style: string;
  bio: string;
}

export interface SwipeResult {
  matched: boolean;
  match?: {
    id: string;
    gameId: string;
  };
}

export async function getSwipeCandidates(sessionId: string) {
  const db = getDb();

  await ensureBotOpponents(db);
  const activeMatch = await findActiveMatchForUser(db, sessionId);

  const swiped = await db.swipe.findMany({
    where: { fromUser: sessionId },
    select: { toUser: true },
  });
  const blockedIds = new Set(swiped.map((item) => item.toUser));

  const candidates = await db.playerSession.findMany({
    where: {
      id: {
        not: sessionId,
        notIn: Array.from(blockedIds),
      },
      isBot: true,
    },
    select: {
      id: true,
      nickname: true,
      cookieToken: true,
    },
    orderBy: { createdAt: "asc" },
    take: 20,
  });

  const profiles = candidates.map((candidate) => {
    const preset = BOT_PRESETS.find((bot) => bot.cookieToken === candidate.cookieToken);
    return {
      id: candidate.id,
      nickname: candidate.nickname ?? "Unknown",
      style: preset?.style ?? "Balanced play",
      bio: preset?.bio ?? "Ready for a quick blackjack duel.",
    } satisfies SwipeCandidate;
  });

  return {
    activeMatch: activeMatch?.game
      ? {
          id: activeMatch.id,
          gameId: activeMatch.game.id,
        }
      : null,
    candidates: profiles,
  };
}

export async function createSwipe(sessionId: string, toUserId: string, liked: boolean): Promise<SwipeResult> {
  const db = getDb();

  return db.$transaction(async (tx) => {
    if (sessionId === toUserId) {
      throw new ApiError(400, "You cannot swipe yourself");
    }

    const [fromUser, toUser] = await Promise.all([
      tx.playerSession.findUnique({ where: { id: sessionId } }),
      tx.playerSession.findUnique({ where: { id: toUserId } }),
    ]);

    if (!fromUser || !toUser) {
      throw new ApiError(404, "User for swipe action was not found");
    }

    const activeMatch = await findActiveMatchForUser(tx, sessionId);
    if (activeMatch) {
      throw new ApiError(409, "Finish your active match before swiping again");
    }

    await tx.swipe.upsert({
      where: {
        fromUser_toUser: {
          fromUser: sessionId,
          toUser: toUserId,
        },
      },
      update: {
        liked,
      },
      create: {
        fromUser: sessionId,
        toUser: toUserId,
        liked,
      },
    });

    if (!liked) {
      return { matched: false };
    }

    if (toUser.isBot && decideBotLike(sessionId, toUserId)) {
      await tx.swipe.upsert({
        where: {
          fromUser_toUser: {
            fromUser: toUserId,
            toUser: sessionId,
          },
        },
        update: {
          liked: true,
        },
        create: {
          fromUser: toUserId,
          toUser: sessionId,
          liked: true,
        },
      });
    }

    const reverseSwipe = await tx.swipe.findUnique({
      where: {
        fromUser_toUser: {
          fromUser: toUserId,
          toUser: sessionId,
        },
      },
      select: { liked: true },
    });

    if (!reverseSwipe?.liked) {
      return { matched: false };
    }

    const targetActiveMatch = await findActiveMatchForUser(tx, toUserId);
    if (targetActiveMatch) {
      throw new ApiError(409, "This user is already in an active match");
    }

    const pair = buildPair(sessionId, toUserId);
    const existing = await tx.match.findUnique({
      where: { pairKey: pair.pairKey },
      include: { game: true },
    });

    if (existing?.game) {
      return {
        matched: true,
        match: {
          id: existing.id,
          gameId: existing.game.id,
        },
      };
    }

    const match = await tx.match.create({
      data: {
        userA: pair.userA,
        userB: pair.userB,
        pairKey: pair.pairKey,
        status: "ACTIVE",
      },
    });

    const game = await tx.game.create({
      data: {
        matchId: match.id,
        state: "READY",
      },
    });

    return {
      matched: true,
      match: {
        id: match.id,
        gameId: game.id,
      },
    };
  });
}

export async function getMatchesForUser(sessionId: string) {
  const db = getDb();

  const matches = await db.match.findMany({
    where: {
      OR: [{ userA: sessionId }, { userB: sessionId }],
    },
    include: {
      game: true,
      playerA: {
        select: { id: true, nickname: true },
      },
      playerB: {
        select: { id: true, nickname: true },
      },
    },
    orderBy: { createdAt: "desc" },
    take: 20,
  });

  return matches.map((match) => {
    const opponent = match.playerA.id === sessionId ? match.playerB : match.playerA;

    return {
      id: match.id,
      status: match.status,
      createdAt: match.createdAt.toISOString(),
      opponent: {
        id: opponent.id,
        nickname: opponent.nickname ?? "Unknown",
      },
      game: {
        id: match.game?.id ?? "",
        state: match.game?.state ?? "UNKNOWN",
      },
    };
  });
}

export async function assertMatchMembership(sessionId: string, matchId: string) {
  const db = getDb();

  const match = await db.match.findFirst({
    where: {
      id: matchId,
      OR: [{ userA: sessionId }, { userB: sessionId }],
    },
    include: { game: true },
  });

  if (!match || !match.game) {
    throw new ApiError(403, "Match not found for current session");
  }

  return match;
}

export async function markMatchCompletedByGame(gameId: string) {
  const db = getDb();

  await db.$transaction(async (tx) => {
    const game = await tx.game.findUnique({
      where: { id: gameId },
      select: { id: true, matchId: true },
    });

    if (!game) {
      return;
    }

    await tx.game.update({
      where: { id: game.id },
      data: { state: "FINISHED" },
    });

    await tx.match.update({
      where: { id: game.matchId },
      data: { status: "COMPLETED" },
    });
  });
}

async function ensureBotOpponents(db: PrismaClient | DbTx) {
  await Promise.all(
    BOT_PRESETS.map((bot) =>
      db.playerSession.upsert({
        where: { cookieToken: bot.cookieToken },
        update: {
          nickname: bot.nickname,
          isBot: true,
        },
        create: {
          cookieToken: bot.cookieToken,
          nickname: bot.nickname,
          isBot: true,
          balance: 1000,
        },
      }),
    ),
  );
}

async function findActiveMatchForUser(db: PrismaClient | DbTx, sessionId: string) {
  return db.match.findFirst({
    where: {
      status: "ACTIVE",
      OR: [{ userA: sessionId }, { userB: sessionId }],
    },
    include: {
      game: true,
    },
    orderBy: { createdAt: "desc" },
  });
}

function decideBotLike(fromUser: string, toBot: string): boolean {
  const seed = `${fromUser}:${toBot}`;
  const score = seed.split("").reduce((sum, char) => sum + char.charCodeAt(0), 0);
  return score % 3 !== 0;
}
