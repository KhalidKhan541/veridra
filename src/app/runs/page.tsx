import Link from "next/link";
import { PlayCircle } from "lucide-react";

import { AutoRefresh } from "@/components/runs/auto-refresh";
import { RetryButton } from "@/components/runs/retry-button";
import { StatusBadge } from "@/components/runs/status-badge";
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
import { formatDate, formatPercent } from "@/lib/format";
import { ensureSeeded } from "@/lib/seed";
import { listRuns } from "@/lib/storage";

export const dynamic = "force-dynamic";

export default async function RunsPage() {
  await ensureSeeded();
  const runs = await listRuns();
  runs.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const inFlight = runs.some((run) => run.status === "queued" || run.status === "running");

  return (
    <div className="space-y-6">
      <AutoRefresh enabled={inFlight} />
      <div>
        <h2 className="text-2xl font-semibold tracking-tight">Evaluations</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Every run records scores, traces and aggregate metrics. Open a dataset to launch another.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>All runs</CardTitle>
          <CardDescription>
            {runs.length} run{runs.length === 1 ? "" : "s"} · refreshes automatically while running
          </CardDescription>
        </CardHeader>
        <CardContent>
          {runs.length === 0 ? (
            <div className="flex flex-col items-center gap-3 py-16 text-center">
              <PlayCircle className="size-8 text-muted-foreground" />
              <p className="font-medium">No evaluations yet</p>
              <Button asChild size="sm">
                <Link href="/datasets">Choose a dataset</Link>
              </Button>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Run</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Pass rate</TableHead>
                  <TableHead>Avg. score</TableHead>
                  <TableHead>Cases</TableHead>
                  <TableHead>Created</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {runs.map((run) => {
                  const progress =
                    run.progress.total === 0
                      ? 0
                      : Math.round((run.progress.completed / run.progress.total) * 100);
                  return (
                    <TableRow key={run.id}>
                      <TableCell>
                        <Link href={`/runs/${run.id}`} className="font-medium hover:text-primary">
                          {run.name}
                        </Link>
                        <p className="mt-0.5 text-xs text-muted-foreground">
                          {run.datasetName} · {run.targetName}
                        </p>
                        {(run.status === "running" || run.status === "queued") && (
                          <div className="mt-2 w-32">
                            <Progress value={progress} />
                          </div>
                        )}
                      </TableCell>
                      <TableCell><StatusBadge status={run.status} /></TableCell>
                      <TableCell className="font-mono text-sm">
                        {formatPercent(run.summary.successRate)}
                      </TableCell>
                      <TableCell className="font-mono text-sm">
                        {run.summary.averageScore.toFixed(2)}
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {run.progress.completed}/{run.progress.total}
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        {formatDate(run.createdAt)}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-2">
                          <Button asChild variant="ghost" size="sm">
                            <Link href={`/runs/${run.id}`}>View</Link>
                          </Button>
                          <RetryButton runId={run.id} />
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
