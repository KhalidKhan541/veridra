import { NextResponse } from "next/server";
import { apiError } from "@/lib/api";
import { startRun } from "@/lib/evaluation/runner";
import { createRun, getDataset, getRun, getTarget } from "@/lib/storage";

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ id: string }> };

export async function POST(_request: Request, { params }: Context) {
  const { id } = await params;
  const previous = await getRun(id);
  if (!previous) return apiError("Run not found", 404);

  const [dataset, target] = await Promise.all([
    getDataset(previous.datasetId),
    getTarget(previous.targetId),
  ]);
  if (!dataset) return apiError("Dataset not found", 404);
  if (!target) return apiError("Target not found", 404);

  const run = await createRun(
    {
      name: `${previous.name} (retry)`,
      datasetId: dataset.id,
      targetId: target.id,
      metricKeys: previous.metricKeys,
    },
    dataset,
    target
  );
  startRun(run.id);

  return NextResponse.json({ run }, { status: 202 });
}
