import { NextResponse } from "next/server";
import { apiError } from "@/lib/api";
import { compareRuns } from "@/lib/evaluation/compare";
import { getRun } from "@/lib/storage";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const baselineId = searchParams.get("baseline");
  const candidateId = searchParams.get("candidate");

  if (!baselineId || !candidateId) {
    return apiError("Both 'baseline' and 'candidate' run ids are required");
  }

  const [baseline, candidate] = await Promise.all([
    getRun(baselineId),
    getRun(candidateId),
  ]);
  if (!baseline || !candidate) return apiError("Run not found", 404);

  return NextResponse.json({ comparison: compareRuns(baseline, candidate) });
}
