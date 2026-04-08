import { fail, ok } from "@/lib/api-response";
import { getMatchesForUser } from "@/lib/matchmaking-service";
import { assertRateLimit } from "@/lib/rate-limit";
import { getOrCreateSession } from "@/lib/session";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const session = await getOrCreateSession();
    assertRateLimit(`matches:get:${session.id}`, 25, 8_000);
    const matches = await getMatchesForUser(session.id);

    return ok({ matches });
  } catch (error) {
    return fail(error, "matches/get");
  }
}
