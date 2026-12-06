import { NextResponse } from "next/server";
import { apiError, parseBody } from "@/lib/api";
import { deleteTarget, getTarget, updateTarget } from "@/lib/storage";
import { targetInputSchema } from "@/lib/validations";

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ id: string }> };

export async function GET(_request: Request, { params }: Context) {
  const { id } = await params;
  const target = await getTarget(id);
  if (!target) return apiError("Target not found", 404);
  return NextResponse.json({ target });
}

export async function PUT(request: Request, { params }: Context) {
  const { id } = await params;
  const { data, error } = await parseBody(request, targetInputSchema);
  if (error) return error;

  const updated = await updateTarget(id, data);
  if (!updated) return apiError("Target not found", 404);
  return NextResponse.json({ target: updated });
}

export async function DELETE(_request: Request, { params }: Context) {
  const { id } = await params;
  const removed = await deleteTarget(id);
  if (!removed) return apiError("Target not found", 404);
  return NextResponse.json({ success: true });
}
