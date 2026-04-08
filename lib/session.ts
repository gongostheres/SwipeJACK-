import { randomUUID } from "node:crypto";
import { cookies } from "next/headers";
import { getDb } from "./db";

const SESSION_COOKIE_NAME = process.env.SESSION_COOKIE_NAME ?? "swipejack_session";
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 365;

export async function getOrCreateSession() {
  const db = getDb();
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;

  if (token) {
    const session = await db.playerSession.findUnique({
      where: { cookieToken: token },
    });

    if (session) {
      return session;
    }
  }

  const nextToken = randomUUID();
  const shortCode = nextToken.slice(0, 4).toUpperCase();
  const session = await db.playerSession.create({
    data: {
      cookieToken: nextToken,
      nickname: `Игрок ${shortCode}`,
      isBot: false,
    },
  });

  cookieStore.set(SESSION_COOKIE_NAME, nextToken, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  });

  return session;
}

export function sessionCookieName() {
  return SESSION_COOKIE_NAME;
}
