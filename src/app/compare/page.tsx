import { CompareView } from "@/components/runs/compare-view";
import { ensureSeeded } from "@/lib/seed";
import { listRuns } from "@/lib/storage";

export const dynamic = "force-dynamic";

export default async function ComparePage({
  searchParams,
}: {
  searchParams: Promise<{ baseline?: string; candidate?: string }>;
}) {
  await ensureSeeded();
  const [params, runs] = await Promise.all([searchParams, listRuns()]);
  const completed = runs
    .filter((run) => run.status === "completed")
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  return (
    <CompareView
      runs={completed.map((run) => ({
        id: run.id,
        name: run.name,
        createdAt: run.createdAt,
        successRate: run.summary.successRate,
        averageScore: run.summary.averageScore,
      }))}
      initialBaseline={params.baseline ?? completed[0]?.id ?? ""}
      initialCandidate={params.candidate ?? completed[1]?.id ?? ""}
    />
  );
}
