import { fail, ok } from "@/lib/api-response";
import { getDb } from "@/lib/db";
import { getOrCreateSession } from "@/lib/session";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    if (process.env.NODE_ENV === "production") {
      return ok({
        error: "Debug endpoint is disabled in production",
      }, 404);
    }

    const session = await getOrCreateSession();
    const db = getDb();
    const { searchParams } = new URL(request.url);
    const roundId = searchParams.get("roundId");

    const round =
      roundId !== null
        ? await db.round.findFirst({
            where: { id: roundId, sessionId: session.id },
            select: { id: true, state: true },
          })
        : await db.round.findFirst({
            where: { sessionId: session.id },
            orderBy: { createdAt: "desc" },
            select: { id: true, state: true },
          });

    if (!round) {
      return ok({
        round: null,
        events: [],
      });
    }

    const events = await db.roundEvent.findMany({
      where: { roundId: round.id },
      orderBy: { createdAt: "desc" },
      take: 20,
      select: {
        type: true,
        payloadJson: true,
        createdAt: true,
      },
    });

    return ok({
      round,
      events: events.map((event) => ({
        ...event,
        createdAt: event.createdAt.toISOString(),
      })),
    });
  } catch (error) {
    return fail(error, "round/events");
  }
}
