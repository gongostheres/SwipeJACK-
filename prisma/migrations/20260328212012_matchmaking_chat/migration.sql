-- CreateTable
CREATE TABLE "Swipe" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "fromUser" TEXT NOT NULL,
    "toUser" TEXT NOT NULL,
    "liked" BOOLEAN NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Swipe_fromUser_fkey" FOREIGN KEY ("fromUser") REFERENCES "PlayerSession" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Swipe_toUser_fkey" FOREIGN KEY ("toUser") REFERENCES "PlayerSession" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Match" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userA" TEXT NOT NULL,
    "userB" TEXT NOT NULL,
    "pairKey" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'ACTIVE',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Match_userA_fkey" FOREIGN KEY ("userA") REFERENCES "PlayerSession" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Match_userB_fkey" FOREIGN KEY ("userB") REFERENCES "PlayerSession" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Game" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "matchId" TEXT NOT NULL,
    "state" TEXT NOT NULL DEFAULT 'READY',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Game_matchId_fkey" FOREIGN KEY ("matchId") REFERENCES "Match" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Message" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "matchId" TEXT NOT NULL,
    "senderId" TEXT NOT NULL,
    "text" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Message_matchId_fkey" FOREIGN KEY ("matchId") REFERENCES "Match" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Message_senderId_fkey" FOREIGN KEY ("senderId") REFERENCES "PlayerSession" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_PlayerSession" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "cookieToken" TEXT NOT NULL,
    "nickname" TEXT,
    "isBot" BOOLEAN NOT NULL DEFAULT false,
    "balance" INTEGER NOT NULL DEFAULT 1000,
    "streak" INTEGER NOT NULL DEFAULT 0,
    "bestStreak" INTEGER NOT NULL DEFAULT 0,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);
INSERT INTO "new_PlayerSession" ("balance", "bestStreak", "cookieToken", "createdAt", "id", "nickname", "streak", "updatedAt") SELECT "balance", "bestStreak", "cookieToken", "createdAt", "id", "nickname", "streak", "updatedAt" FROM "PlayerSession";
DROP TABLE "PlayerSession";
ALTER TABLE "new_PlayerSession" RENAME TO "PlayerSession";
CREATE UNIQUE INDEX "PlayerSession_cookieToken_key" ON "PlayerSession"("cookieToken");
CREATE INDEX "PlayerSession_createdAt_idx" ON "PlayerSession"("createdAt");
CREATE TABLE "new_Round" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "sessionId" TEXT NOT NULL,
    "gameId" TEXT,
    "state" TEXT NOT NULL,
    "bet" INTEGER NOT NULL,
    "balanceBefore" INTEGER NOT NULL,
    "balanceAfter" INTEGER,
    "outcome" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Round_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "PlayerSession" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Round_gameId_fkey" FOREIGN KEY ("gameId") REFERENCES "Game" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
INSERT INTO "new_Round" ("balanceAfter", "balanceBefore", "bet", "createdAt", "id", "outcome", "sessionId", "state", "updatedAt") SELECT "balanceAfter", "balanceBefore", "bet", "createdAt", "id", "outcome", "sessionId", "state", "updatedAt" FROM "Round";
DROP TABLE "Round";
ALTER TABLE "new_Round" RENAME TO "Round";
CREATE INDEX "Round_sessionId_createdAt_idx" ON "Round"("sessionId", "createdAt" DESC);
CREATE INDEX "Round_sessionId_state_idx" ON "Round"("sessionId", "state");
CREATE INDEX "Round_gameId_state_idx" ON "Round"("gameId", "state");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;

-- CreateIndex
CREATE INDEX "Swipe_toUser_liked_idx" ON "Swipe"("toUser", "liked");

-- CreateIndex
CREATE UNIQUE INDEX "Swipe_fromUser_toUser_key" ON "Swipe"("fromUser", "toUser");

-- CreateIndex
CREATE UNIQUE INDEX "Match_pairKey_key" ON "Match"("pairKey");

-- CreateIndex
CREATE INDEX "Match_userA_status_idx" ON "Match"("userA", "status");

-- CreateIndex
CREATE INDEX "Match_userB_status_idx" ON "Match"("userB", "status");

-- CreateIndex
CREATE UNIQUE INDEX "Game_matchId_key" ON "Game"("matchId");

-- CreateIndex
CREATE INDEX "Game_state_idx" ON "Game"("state");

-- CreateIndex
CREATE INDEX "Message_matchId_createdAt_idx" ON "Message"("matchId", "createdAt");
