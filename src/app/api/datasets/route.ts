import { NextResponse } from "next/server";
import { parseBody } from "@/lib/api";
import { ensureSeeded } from "@/lib/seed";
import { createDataset, listDatasets } from "@/lib/storage";
import { datasetInputSchema } from "@/lib/validations";

export const dynamic = "force-dynamic";

export async function GET() {
  await ensureSeeded();
  return NextResponse.json({ datasets: await listDatasets() });
}

export async function POST(request: Request) {
  const { data, error } = await parseBody(request, datasetInputSchema);
  if (error) return error;

  const created = await createDataset(data);
  return NextResponse.json({ dataset: created }, { status: 201 });
}
