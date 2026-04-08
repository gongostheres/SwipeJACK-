import { getDb } from "@/lib/db";
import { ok } from "@/lib/api-response";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET() {
  const db = getDb();
  await db.$queryRaw`SELECT 1`;

  return ok({
    status: "ok",
    time: new Date().toISOString(),
  });
}
