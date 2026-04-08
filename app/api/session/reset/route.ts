import { fail, ok } from "@/lib/api-response";
import { resetSessionProgress } from "@/lib/game-service";
import { assertRateLimit } from "@/lib/rate-limit";
import { getOrCreateSession } from "@/lib/session";
import { resetSessionSchema } from "@/lib/validators";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => ({}));
    resetSessionSchema.parse(body);
    const session = await getOrCreateSession();
    assertRateLimit(`session:reset:${session.id}`, 5, 10_000);
    const result = await resetSessionProgress(session.id);

    return ok({
      session: result,
    });
  } catch (error) {
    return fail(error, "session/reset");
  }
}
