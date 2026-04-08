import { listChatMessages, postChatMessage } from "@/lib/chat-service";
import { fail, ok } from "@/lib/api-response";
import { assertRateLimit } from "@/lib/rate-limit";
import { getOrCreateSession } from "@/lib/session";
import { z } from "zod";

const messageBodySchema = z.object({
  text: z.string().min(1),
});

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  context: {
    params: Promise<{ matchId: string }>;
  },
) {
  try {
    const session = await getOrCreateSession();
    assertRateLimit(`chat:get:${session.id}`, 60, 8_000);
    const { matchId } = await context.params;
    const messages = await listChatMessages(session.id, matchId);
    return ok({ messages });
  } catch (error) {
    return fail(error, "chat/by-id/get");
  }
}

export async function POST(
  request: Request,
  context: {
    params: Promise<{ matchId: string }>;
  },
) {
  try {
    const session = await getOrCreateSession();
    assertRateLimit(`chat:post:${session.id}`, 60, 8_000);
    const { matchId } = await context.params;

    const body = await request.json().catch(() => ({}));
    const payload = messageBodySchema.parse(body);
    const message = await postChatMessage(session.id, matchId, payload.text);
    return ok({ message });
  } catch (error) {
    return fail(error, "chat/by-id/post");
  }
}
