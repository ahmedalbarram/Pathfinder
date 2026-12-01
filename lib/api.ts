import { NextResponse } from "next/server";
import type { ZodError } from "zod";

export const json = (body: unknown, status = 200) => NextResponse.json(body, { status });

export async function readJson(req: Request): Promise<unknown> {
  try {
    return await req.json();
  } catch {
    return null;
  }
}

/** First validation problem as { field, message }, in the shape the forms already understand. */
export function firstIssue(err: ZodError) {
  const issue = err.issues[0];
  const field = typeof issue?.path[0] === "string" ? issue.path[0] : undefined;
  return { field, message: issue?.message ?? "Check the details and try again." };
}
