import type { MatchPair } from "./types";

export function buildPair(firstUserId: string, secondUserId: string): MatchPair {
  if (firstUserId === secondUserId) {
    throw new Error("Cannot build a match pair with the same user");
  }

  const [userA, userB] = [firstUserId, secondUserId].sort();

  return {
    userA,
    userB,
    pairKey: `${userA}::${userB}`,
  };
}
