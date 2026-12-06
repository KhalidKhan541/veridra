import { NextResponse } from "next/server";
import { listDatasets, listRuns, listTargets } from "@/lib/storage";

export const dynamic = "force-dynamic";

export async function GET() {
  const [datasets, targets, runs] = await Promise.all([
    listDatasets(),
    listTargets(),
    listRuns(),
  ]);

  return NextResponse.json({
    status: "ok",
    timestamp: new Date().toISOString(),
    counts: {
      datasets: datasets.length,
      targets: targets.length,
      runs: runs.length,
    },
  });
}
