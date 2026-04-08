import { normalizeChatText } from "@/domain/chat";
import { ApiError } from "@/lib/api-error";
import { getDb } from "@/lib/db";
import { assertMatchMembership } from "@/lib/matchmaking-service";

const MESSAGE_MAX_LENGTH = 500;

export async function listChatMessages(sessionId: string, matchId: string) {
  await assertMatchMembership(sessionId, matchId);

  const db = getDb();
  const messages = await db.message.findMany({
    where: { matchId },
    orderBy: { createdAt: "asc" },
    take: 200,
    include: {
      sender: {
        select: {
          id: true,
          nickname: true,
        },
      },
    },
  });

  return messages.map((message) => ({
    id: message.id,
    text: message.text,
    createdAt: message.createdAt.toISOString(),
    sender: {
      id: message.sender.id,
      nickname: message.sender.nickname ?? "Unknown",
      isCurrentUser: message.sender.id === sessionId,
    },
  }));
}

export async function postChatMessage(sessionId: string, matchId: string, text: string) {
  await assertMatchMembership(sessionId, matchId);

  const normalized = normalizeChatText(text);
  if (!normalized) {
    throw new ApiError(400, "Сообщение не может быть пустым");
  }

  if (normalized.length > MESSAGE_MAX_LENGTH) {
    throw new ApiError(400, "Сообщение слишком длинное");
  }

  const db = getDb();
  const message = await db.message.create({
    data: {
      matchId,
      senderId: sessionId,
      text: normalized,
    },
    include: {
      sender: {
        select: {
          id: true,
          nickname: true,
        },
      },
    },
  });

  return {
    id: message.id,
    text: message.text,
    createdAt: message.createdAt.toISOString(),
    sender: {
      id: message.sender.id,
      nickname: message.sender.nickname ?? "Unknown",
      isCurrentUser: true,
    },
  };
}
