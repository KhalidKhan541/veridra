import { NextResponse } from "next/server";
import { apiError, parseBody } from "@/lib/api";
import { deleteDataset, getDataset, updateDataset } from "@/lib/storage";
import { datasetInputSchema } from "@/lib/validations";

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ id: string }> };

export async function GET(_request: Request, { params }: Context) {
  const { id } = await params;
  const dataset = await getDataset(id);
  if (!dataset) return apiError("Dataset not found", 404);
  return NextResponse.json({ dataset });
}

export async function PUT(request: Request, { params }: Context) {
  const { id } = await params;
  const { data, error } = await parseBody(request, datasetInputSchema);
  if (error) return error;

  const updated = await updateDataset(id, data);
  if (!updated) return apiError("Dataset not found", 404);
  return NextResponse.json({ dataset: updated });
}

export async function DELETE(_request: Request, { params }: Context) {
  const { id } = await params;
  const removed = await deleteDataset(id);
  if (!removed) return apiError("Dataset not found", 404);
  return NextResponse.json({ success: true });
}
