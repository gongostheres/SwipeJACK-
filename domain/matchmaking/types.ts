export type MatchStatus = "ACTIVE" | "COMPLETED";

export interface SwipeInput {
  fromUser: string;
  toUser: string;
  liked: boolean;
}

export interface MatchPair {
  userA: string;
  userB: string;
  pairKey: string;
}
