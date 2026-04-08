import type {
  ChatMessagesResponse,
  ChatMessageResponse,
  HistoryResponse,
  MatchListResponse,
  RoundResponse,
  SwipeActionResponse,
  SwipeFeedResponse,
} from "@/lib/contracts";

interface ApiErrorBody {
  error?: string;
  traceId?: string;
}

export async function fetchHistory(): Promise<HistoryResponse> {
  const response = await fetch("/api/history", {
    method: "GET",
    cache: "no-store",
  });

  return handleJson<HistoryResponse>(response);
}

export async function startRound(bet: number, matchId?: string): Promise<RoundResponse> {
  const response = await fetch("/api/round/start", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ bet, matchId }),
  });

  return handleJson<RoundResponse>(response);
}

export async function roundHit(roundId: string): Promise<RoundResponse> {
  return sendRoundAction("/api/round/hit", roundId);
}

export async function roundStand(roundId: string): Promise<RoundResponse> {
  return sendRoundAction("/api/round/stand", roundId);
}

export async function roundDouble(roundId: string): Promise<RoundResponse> {
  return sendRoundAction("/api/round/double", roundId);
}

export async function resetSession(): Promise<{ session: { balance: number; streak: number; bestStreak: number } }> {
  const response = await fetch("/api/session/reset", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ confirm: true }),
  });

  return handleJson(response);
}

export async function fetchSwipeFeed(): Promise<SwipeFeedResponse> {
  const response = await fetch("/api/swipe", {
    method: "GET",
    cache: "no-store",
  });

  return handleJson<SwipeFeedResponse>(response);
}

export async function submitSwipe(toUserId: string, liked: boolean): Promise<SwipeActionResponse> {
  const response = await fetch("/api/swipe", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ toUserId, liked }),
  });

  return handleJson<SwipeActionResponse>(response);
}

export async function fetchMatches(): Promise<MatchListResponse> {
  const response = await fetch("/api/matches", {
    method: "GET",
    cache: "no-store",
  });

  return handleJson<MatchListResponse>(response);
}

export async function fetchChat(matchId: string): Promise<ChatMessagesResponse> {
  const response = await fetch(`/api/chat/${matchId}`, {
    method: "GET",
    cache: "no-store",
  });

  return handleJson<ChatMessagesResponse>(response);
}

export async function sendChat(matchId: string, text: string): Promise<ChatMessageResponse> {
  const response = await fetch(`/api/chat/${matchId}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ text }),
  });

  return handleJson<ChatMessageResponse>(response);
}

async function sendRoundAction(endpoint: string, roundId: string): Promise<RoundResponse> {
  const response = await fetch(endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ roundId }),
  });

  return handleJson<RoundResponse>(response);
}

async function handleJson<T>(response: Response): Promise<T> {
  if (!response.ok) {
    const errorPayload = (await response.json().catch(() => ({}))) as ApiErrorBody;
    const details = errorPayload.traceId ? ` (trace: ${errorPayload.traceId})` : "";
    throw new Error(`${errorPayload.error ?? "Request failed"}${details}`);
  }

  return (await response.json()) as T;
}
