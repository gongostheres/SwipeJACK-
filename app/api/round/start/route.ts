import { fail, ok } from "@/lib/api-response";
import { startRoundForSession } from "@/lib/game-service";
import { assertRateLimit } from "@/lib/rate-limit";
import { getOrCreateSession } from "@/lib/session";
import { startRoundSchema } from "@/lib/validators";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => ({}));
    const payload = startRoundSchema.parse(body);
    const session = await getOrCreateSession();
    assertRateLimit(`round:start:${session.id}`, 16, 8_000);
    const result = await startRoundForSession(session.id, payload.bet, payload.matchId);

    return ok(result);
  } catch (error) {
    return fail(error, "round/start");
  }
}
