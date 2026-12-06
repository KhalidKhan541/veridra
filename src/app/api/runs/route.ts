import { NextResponse } from "next/server";
import { apiError, parseBody } from "@/lib/api";
import { startRun } from "@/lib/evaluation/runner";
import { ensureSeeded } from "@/lib/seed";
import { createRun, getDataset, getTarget, listRuns } from "@/lib/storage";
import { runInputSchema } from "@/lib/validations";

export const dynamic = "force-dynamic";

export async function GET() {
  await ensureSeeded();
  const runs = await listRuns();
  runs.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return NextResponse.json({ runs });
}

export async function POST(request: Request) {
  await ensureSeeded();
  const { data, error } = await parseBody(request, runInputSchema);
  if (error) return error;

  const [dataset, target] = await Promise.all([
    getDataset(data.datasetId),
    getTarget(data.targetId),
  ]);
  if (!dataset) return apiError("Dataset not found", 404);
  if (!target) return apiError("Target not found", 404);

  const run = await createRun(data, dataset, target);
  startRun(run.id);

  return NextResponse.json({ run }, { status: 202 });
}
