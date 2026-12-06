import { NextResponse } from "next/server";
import { apiError } from "@/lib/api";
import { deleteRun, getRun } from "@/lib/storage";

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ id: string }> };

export async function GET(_request: Request, { params }: Context) {
  const { id } = await params;
  const run = await getRun(id);
  if (!run) return apiError("Run not found", 404);
  return NextResponse.json({ run });
}

export async function DELETE(_request: Request, { params }: Context) {
  const { id } = await params;
  const removed = await deleteRun(id);
  if (!removed) return apiError("Run not found", 404);
  return NextResponse.json({ success: true });
}
