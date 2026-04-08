import { fail, ok } from "@/lib/api-response";
import { createSwipe, getSwipeCandidates } from "@/lib/matchmaking-service";
import { assertRateLimit } from "@/lib/rate-limit";
import { getOrCreateSession } from "@/lib/session";
import { swipeSchema } from "@/lib/validators";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const session = await getOrCreateSession();
    assertRateLimit(`swipe:feed:${session.id}`, 30, 8_000);
    const payload = await getSwipeCandidates(session.id);
    return ok(payload);
  } catch (error) {
    return fail(error, "swipe/get");
  }
}

export async function POST(request: Request) {
  try {
    const session = await getOrCreateSession();
    assertRateLimit(`swipe:post:${session.id}`, 30, 8_000);
    const body = await request.json().catch(() => ({}));
    const payload = swipeSchema.parse(body);
    const result = await createSwipe(session.id, payload.toUserId, payload.liked);

    return ok(result);
  } catch (error) {
    return fail(error, "swipe/post");
  }
}
