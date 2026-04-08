import { listChatMessages, postChatMessage } from "@/lib/chat-service";
import { ApiError } from "@/lib/api-error";
import { fail, ok } from "@/lib/api-response";
import { assertRateLimit } from "@/lib/rate-limit";
import { getOrCreateSession } from "@/lib/session";
import { chatMessageSchema } from "@/lib/validators";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const session = await getOrCreateSession();
    assertRateLimit(`chat:get:${session.id}`, 60, 8_000);

    const url = new URL(request.url);
    const matchId = url.searchParams.get("matchId");
    if (!matchId) {
      throw new ApiError(400, "matchId обязателен");
    }

    const messages = await listChatMessages(session.id, matchId);
    return ok({ messages });
  } catch (error) {
    return fail(error, "chat/get");
  }
}

export async function POST(request: Request) {
  try {
    const session = await getOrCreateSession();
    assertRateLimit(`chat:post:${session.id}`, 60, 8_000);

    const body = await request.json().catch(() => ({}));
    const payload = chatMessageSchema.parse(body);
    const message = await postChatMessage(session.id, payload.matchId, payload.text);

    return ok({ message });
  } catch (error) {
    return fail(error, "chat/post");
  }
}
