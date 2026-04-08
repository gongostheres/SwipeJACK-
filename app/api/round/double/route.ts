import { fail, ok } from "@/lib/api-response";
import { applyActionForSession } from "@/lib/game-service";
import { assertRateLimit } from "@/lib/rate-limit";
import { getOrCreateSession } from "@/lib/session";
import { roundActionSchema } from "@/lib/validators";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => ({}));
    const payload = roundActionSchema.parse(body);
    const session = await getOrCreateSession();
    assertRateLimit(`round:double:${session.id}`, 20, 8_000);
    const result = await applyActionForSession(session.id, payload.roundId, "double");

    return ok(result);
  } catch (error) {
    return fail(error, "round/double");
  }
}
