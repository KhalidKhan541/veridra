import { NextResponse } from "next/server";
import { z } from "zod";

export function apiError(
  message: string,
  status = 400,
  extra: Record<string, unknown> = {}
): NextResponse {
  return NextResponse.json({ error: message, ...extra }, { status });
}

type ParseResult<T> =
  | { data: T; error: null }
  | { data: null; error: NextResponse };

export async function parseBody<S extends z.ZodTypeAny>(
  request: Request,
  schema: S
): Promise<ParseResult<z.infer<S>>> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return { data: null, error: apiError("Request body must be valid JSON") };
  }

  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return {
      data: null,
      error: apiError("Validation failed", 422, {
        issues: parsed.error.issues.map((issue) => ({
          path: issue.path.join("."),
          message: issue.message,
        })),
      }),
    };
  }

  return { data: parsed.data, error: null };
}
