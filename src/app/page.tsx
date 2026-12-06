import Link from "next/link";
import { ArrowRight, Bot, Database, PlayCircle, Sparkles } from "lucide-react";

import { AutoRefresh } from "@/components/runs/auto-refresh";
import { StatusBadge } from "@/components/runs/status-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { formatDate, formatPercent } from "@/lib/format";
import { METRICS } from "@/lib/evaluation/metrics";
import { ensureSeeded } from "@/lib/seed";
import { listDatasets, listRuns, listTargets } from "@/lib/storage";

export const dynamic = "force-dynamic";

export default async function Home() {
  await ensureSeeded();
  const [datasets, targets, runs] = await Promise.all([
    listDatasets(),
    listTargets(),
    listRuns(),
  ]);
  runs.sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  const completed = runs.filter((run) => run.status === "completed");
  const averageScore =
    completed.length === 0
      ? 0
      : completed.reduce((sum, run) => sum + run.summary.averageScore, 0) / completed.length;
  const successRate =
    completed.length === 0
      ? 0
      : completed.reduce((sum, run) => sum + run.summary.successRate, 0) / completed.length;
  const totalCases = runs.reduce((sum, run) => sum + run.summary.totalCases, 0);

  const stats = [
    { label: "Datasets", value: datasets.length, hint: "labelled gold sets", icon: Database },
    { label: "Targets", value: targets.length, hint: "agents under test", icon: Bot },
    { label: "Evaluations", value: runs.length, hint: `${totalCases} cases executed`, icon: PlayCircle },
    {
      label: "Avg. score",
      value: averageScore.toFixed(2),
      hint: formatPercent(successRate) + " case pass rate",
      icon: Sparkles,
    },
  ];

  return (
    <div className="space-y-8">
      <AutoRefresh enabled={runs.some((run) => run.status === "queued" || run.status === "running")} />

      <section className="relative overflow-hidden rounded-2xl border border-border bg-card p-8 sm:p-12">
        <div className="absolute -right-24 -top-24 size-72 rounded-full bg-primary/10 blur-3xl" />
        <div className="relative max-w-3xl">
          <Badge variant="default" className="mb-4">
            Production-ready evaluation loop
          </Badge>
          <h2 className="text-balance text-3xl font-semibold tracking-tight sm:text-4xl">
            Know whether your agent actually works.
          </h2>
          <p className="mt-4 max-w-2xl text-sm leading-7 text-muted-foreground sm:text-base">
            Veridra runs repeatable evaluations across RAG grounding, answer quality and tool
            trajectories. Score every case, inspect traces, and compare runs before you ship.
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Button asChild>
              <Link href="/datasets/new">
                Create a dataset <ArrowRight className="size-4" />
              </Link>
            </Button>
            <Button asChild variant="outline">
              <Link href="/runs">View evaluations</Link>
            </Button>
          </div>
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <Card key={stat.label}>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardDescription>{stat.label}</CardDescription>
                <Icon className="size-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <p className="text-3xl font-semibold tracking-tight">{stat.value}</p>
                <p className="mt-1 text-xs text-muted-foreground">{stat.hint}</p>
              </CardContent>
            </Card>
          );
        })}
      </section>

      <section className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Recent evaluations</CardTitle>
              <CardDescription>Latest runs across all datasets and targets</CardDescription>
            </div>
            <Button asChild variant="ghost" size="sm">
              <Link href="/runs">All runs</Link>
            </Button>
          </CardHeader>
          <CardContent>
            {runs.length === 0 ? (
              <p className="py-8 text-center text-sm text-muted-foreground">
                No evaluations yet. Open a dataset to launch your first run.
              </p>
            ) : (
              <div className="divide-y divide-border">
                {runs.slice(0, 6).map((run) => (
                  <Link
                    key={run.id}
                    href={`/runs/${run.id}`}
                    className="flex flex-wrap items-center justify-between gap-3 py-3 transition-colors hover:text-primary"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">{run.name}</p>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        {run.datasetName} · {run.targetName}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="font-mono text-xs text-muted-foreground">
                        {formatDate(run.createdAt)}
                      </span>
                      <StatusBadge status={run.status} />
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Built-in metrics</CardTitle>
            <CardDescription>{METRICS.length} deterministic scorers</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {METRICS.slice(0, 6).map((metric) => (
                <div key={metric.key} className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-medium">{metric.name}</p>
                    <p className="text-xs capitalize text-muted-foreground">{metric.category}</p>
                  </div>
                  <span className="shrink-0 font-mono text-xs text-muted-foreground">
                    ≥ {metric.unit === "ms" ? `${metric.threshold}ms` : metric.threshold}
                  </span>
                </div>
              ))}
            </div>
            <Button asChild variant="link" size="sm" className="mt-4 px-0">
              <Link href="/compare">Compare two runs</Link>
            </Button>
          </CardContent>
        </Card>
      </section>
    </div>
  );
}
