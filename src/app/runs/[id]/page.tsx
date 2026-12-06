import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, GitCompare } from "lucide-react";

import { AutoRefresh } from "@/components/runs/auto-refresh";
import { CaseResultRow } from "@/components/runs/case-result-row";
import { RetryButton } from "@/components/runs/retry-button";
import { StatusBadge } from "@/components/runs/status-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatDate, formatDuration, formatPercent, formatScore } from "@/lib/format";
import { ensureSeeded } from "@/lib/seed";
import { getRun } from "@/lib/storage";

export const dynamic = "force-dynamic";

export default async function RunDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await ensureSeeded();
  const { id } = await params;
  const run = await getRun(id);
  if (!run) notFound();

  const inFlight = run.status === "queued" || run.status === "running";
  const progress =
    run.progress.total === 0 ? 0 : (run.progress.completed / run.progress.total) * 100;
  const stats = [
    { label: "Case pass rate", value: formatPercent(run.summary.successRate), hint: `${run.summary.passedCases}/${run.summary.totalCases} passed` },
    { label: "Average score", value: run.summary.averageScore.toFixed(2), hint: "across all scored metrics" },
    { label: "p50 latency", value: formatDuration(run.summary.p50LatencyMs), hint: `p95 ${formatDuration(run.summary.p95LatencyMs)}` },
    { label: "Metric coverage", value: `${run.metrics.length}`, hint: `${run.metricKeys.length} selected` },
  ];

  return (
    <div className="space-y-6">
      <AutoRefresh enabled={inFlight} />
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <Button asChild variant="ghost" size="sm" className="mb-3 -ml-3">
            <Link href="/runs">
              <ArrowLeft className="size-4" /> Evaluations
            </Link>
          </Button>
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="text-2xl font-semibold tracking-tight">{run.name}</h2>
            <StatusBadge status={run.status} />
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            <Link href={`/datasets/${run.datasetId}`} className="hover:text-primary">
              {run.datasetName}
            </Link>{" "}
            →{" "}
            <Link href={`/targets/${run.targetId}/edit`} className="hover:text-primary">
              {run.targetName}
            </Link>{" "}
            · Started {formatDate(run.createdAt)}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button asChild variant="outline">
            <Link href={`/compare?baseline=${run.id}`}>
              <GitCompare className="size-4" /> Compare
            </Link>
          </Button>
          <RetryButton runId={run.id} compact={false} />
        </div>
      </div>

      {inFlight && (
        <Card>
          <CardContent className="space-y-2 py-5">
            <div className="flex justify-between text-sm">
              <span className="font-medium">Running evaluation</span>
              <span className="font-mono text-muted-foreground">
                {run.progress.completed}/{run.progress.total}
              </span>
            </div>
            <Progress value={progress} />
          </CardContent>
        </Card>
      )}

      {run.error && (
        <div className="rounded-lg border border-destructive/40 bg-destructive/10 p-4 text-sm text-destructive">
          {run.error}
        </div>
      )}

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => (
          <Card key={stat.label}>
            <CardHeader className="pb-2">
              <CardDescription>{stat.label}</CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-semibold tracking-tight">{stat.value}</p>
              <p className="mt-1 text-xs text-muted-foreground">{stat.hint}</p>
            </CardContent>
          </Card>
        ))}
      </section>

      <Card>
        <CardHeader>
          <CardTitle>Aggregate metrics</CardTitle>
          <CardDescription>Mean scores and pass counts across evaluated cases.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {run.metrics.length === 0 && (
            <p className="text-sm text-muted-foreground">Metrics appear when the run finishes.</p>
          )}
          {run.metrics.map((metric) => {
            const isMs = metric.unit === "ms";
            const ratio = isMs
              ? Math.min(1, metric.mean / Math.max(metric.threshold, 1))
              : metric.mean;
            return (
              <div key={metric.key} className="space-y-2 rounded-lg border border-border p-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-sm font-medium">{metric.name}</p>
                    <p className="text-xs capitalize text-muted-foreground">{metric.category}</p>
                  </div>
                  <span className="font-mono text-lg font-semibold">
                    {formatScore(metric.mean, metric.unit)}
                  </span>
                </div>
                <Progress value={ratio * 100} />
                <div className="flex justify-between text-xs text-muted-foreground">
                  <span>
                    {isMs ? "≤" : "≥"} {metric.threshold}
                    {isMs ? "ms" : ""}
                  </span>
                  <span>
                    {metric.passedCount}/{metric.evaluatedCount} passed
                  </span>
                </div>
              </div>
            );
          })}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Case results</CardTitle>
          <CardDescription>Expand a row to inspect outputs, scores and the full trace.</CardDescription>
        </CardHeader>
        <CardContent>
          {run.results.length === 0 ? (
            <p className="py-10 text-center text-sm text-muted-foreground">
              Results appear as cases complete.
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-10" />
                  <TableHead className="w-10">#</TableHead>
                  <TableHead>Input</TableHead>
                  <TableHead>Result</TableHead>
                  <TableHead>Latency</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {run.results.map((result, index) => (
                  <CaseResultRow key={result.caseId} result={result} index={index} />
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <div className="flex flex-wrap gap-1.5">
        {run.metricKeys.map((key) => (
          <Badge key={key} variant="outline" className="font-mono text-[10px]">
            {key}
          </Badge>
        ))}
      </div>
    </div>
  );
}
