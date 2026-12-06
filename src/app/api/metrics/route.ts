import { NextResponse } from "next/server";
import { METRICS } from "@/lib/evaluation/metrics";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json({ metrics: METRICS });
}
