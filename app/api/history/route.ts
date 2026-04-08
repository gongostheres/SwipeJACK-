import { fail, ok } from "@/lib/api-response";
import { historyForSession } from "@/lib/game-service";
import { assertRateLimit } from "@/lib/rate-limit";
import { getOrCreateSession } from "@/lib/session";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET() {
  try {
    const session = await getOrCreateSession();
    assertRateLimit(`history:${session.id}`, 30, 8_000);
    const result = await historyForSession(session.id);

    return ok(result);
  } catch (error) {
    return fail(error, "history/get");
  }
}
