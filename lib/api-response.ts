import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { mapApiError } from "./game-service";

export function ok<T>(payload: T, status = 200) {
  return NextResponse.json(payload, { status });
}

export function fail(error: unknown, context: string) {
  const apiError = mapApiError(error);
  const traceId = randomUUID();

  if (process.env.NODE_ENV !== "test") {
    console.error("API error", {
      context,
      traceId,
      status: apiError.status,
      message: apiError.message,
      cause: error instanceof Error ? error.stack : String(error),
    });
  }

  return NextResponse.json(
    {
      error: apiError.message,
      traceId,
    },
    { status: apiError.status },
  );
}
