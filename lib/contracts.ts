import type { GameSnapshot } from "@/domain/blackjack";

export interface SessionStats {
  balance: number;
  streak: number;
  bestStreak: number;
}

export interface RoundResponse {
  round: GameSnapshot;
  session: SessionStats;
}

export interface HistoryItem {
  id: string;
  bet: number;
  outcome: string | null;
  balanceBefore: number;
  balanceAfter: number | null;
  createdAt: string;
}

export interface HistoryResponse {
  history: HistoryItem[];
  stats: {
    played: number;
    wins: number;
    losses: number;
    pushes: number;
    bank: number;
    streak: number;
    bestStreak: number;
  };
  activeRound: GameSnapshot | null;
}

export interface SwipeCandidate {
  id: string;
  nickname: string;
  style: string;
  bio: string;
}

export interface SwipeFeedResponse {
  activeMatch: {
    id: string;
    gameId: string;
  } | null;
  candidates: SwipeCandidate[];
}

export interface SwipeActionResponse {
  matched: boolean;
  match?: {
    id: string;
    gameId: string;
  };
}

export interface MatchListResponse {
  matches: Array<{
    id: string;
    status: string;
    createdAt: string;
    opponent: {
      id: string;
      nickname: string;
    };
    game: {
      id: string;
      state: string;
    };
  }>;
}

export interface ChatMessage {
  id: string;
  text: string;
  createdAt: string;
  sender: {
    id: string;
    nickname: string;
    isCurrentUser: boolean;
  };
}

export interface ChatMessagesResponse {
  messages: ChatMessage[];
}

export interface ChatMessageResponse {
  message: ChatMessage;
}
