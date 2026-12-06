import { NextResponse } from "next/server";
import { parseBody } from "@/lib/api";
import { ensureSeeded } from "@/lib/seed";
import { createTarget, listTargets } from "@/lib/storage";
import { targetInputSchema } from "@/lib/validations";

export const dynamic = "force-dynamic";

export async function GET() {
  await ensureSeeded();
  return NextResponse.json({ targets: await listTargets() });
}

export async function POST(request: Request) {
  const { data, error } = await parseBody(request, targetInputSchema);
  if (error) return error;

  const created = await createTarget(data);
  return NextResponse.json({ target: created }, { status: 201 });
}
