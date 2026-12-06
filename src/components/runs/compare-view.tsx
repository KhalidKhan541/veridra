"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, GitCompare } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatDate, formatPercent, formatScore } from "@/lib/format";
import type { RunComparison } from "@/lib/types";

interface RunOption {
  id: string;
  name: string;
  createdAt: string;
  successRate: number;
  averageScore: number;
}

const selectClass =
  "flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

function Delta({ value, unit }: { value: number | null; unit: "score" | "ms" }) {
  if (value === null) return <span className="text-muted-foreground">—</span>;
  const sign = value > 0 ? "+" : "";
  return (
    <span className={value > 0 ? "text-success" : value < 0 ? "text-destructive" : ""}>
      {sign}
      {formatScore(value, unit)}
    </span>
  );
}

export function CompareView({
  runs,
  initialBaseline,
  initialCandidate,
}: {
  runs: RunOption[];
  initialBaseline: string;
  initialCandidate: string;
}) {
  const [baseline, setBaseline] = useState(initialBaseline);
  const [candidate, setCandidate] = useState(initialCandidate);
  const [comparison, setComparison] = useState<RunComparison | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!baseline || !candidate) {
      setComparison(null);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const response = await fetch(
        `/api/compare?baseline=${encodeURIComponent(baseline)}&candidate=${encodeURIComponent(candidate)}`
      );
      const payload = (await response.json()) as { comparison?: RunComparison; error?: string };
      if (!response.ok || !payload.comparison) {
        setError(payload.error ?? "Could not compare these runs.");
        return;
      }
      setComparison(payload.comparison);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Network error");
    } finally {
      setLoading(false);
    }
  }, [baseline, candidate]);

  useEffect(() => {
    void load();
  }, [load]);

  const successDelta =
    comparison === null
      ? null
      : comparison.candidateSuccessRate - comparison.baselineSuccessRate;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-semibold tracking-tight">Compare evaluations</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Pick a baseline and a candidate to see regressions and improvements metric by metric.
        </p>
      </div>

      <Card>
        <CardContent className="grid gap-4 py-5 md:grid-cols-[1fr_auto_1fr] md:items-end">
          <div className="space-y-2">
            <label className="text-sm font-medium" htmlFor="baseline-run">Baseline</label>
            <select
              id="baseline-run"
              className={selectClass}
              value={baseline}
              onChange={(event) => setBaseline(event.target.value)}
            >
              <option value="">Select a run</option>
              {runs.map((run) => (
                <option key={run.id} value={run.id}>
                  {run.name} · {formatDate(run.createdAt)}
                </option>
              ))}
            </select>
          </div>
          <div className="flex justify-center pb-2">
            <ArrowRight className="size-5 rotate-90 text-muted-foreground md:rotate-0" />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium" htmlFor="candidate-run">Candidate</label>
            <select
              id="candidate-run"
              className={selectClass}
              value={candidate}
              onChange={(event) => setCandidate(event.target.value)}
            >
              <option value="">Select a run</option>
              {runs.map((run) => (
                <option key={run.id} value={run.id}>
                  {run.name} · {formatDate(run.createdAt)}
                </option>
              ))}
            </select>
          </div>
        </CardContent>
      </Card>

      {error && <p className="text-sm text-destructive">{error}</p>}
      {loading && <p className="text-sm text-muted-foreground">Comparing runs...</p>}

      {comparison && (
        <>
          <section className="grid gap-4 sm:grid-cols-3">
            <Card>
              <CardHeader className="pb-2"><CardDescription>Baseline pass rate</CardDescription></CardHeader>
              <CardContent>
                <p className="text-2xl font-semibold">{formatPercent(comparison.baselineSuccessRate)}</p>
                <Link href={`/runs/${comparison.baseline.id}`} className="text-xs text-muted-foreground hover:text-primary">
                  {comparison.baseline.name}
                </Link>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2"><CardDescription>Candidate pass rate</CardDescription></CardHeader>
              <CardContent>
                <p className="text-2xl font-semibold">{formatPercent(comparison.candidateSuccessRate)}</p>
                <Link href={`/runs/${comparison.candidate.id}`} className="text-xs text-muted-foreground hover:text-primary">
                  {comparison.candidate.name}
                </Link>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2"><CardDescription>Pass-rate delta</CardDescription></CardHeader>
              <CardContent>
                <p className={`text-2xl font-semibold ${successDelta !== null && successDelta < 0 ? "text-destructive" : "text-success"}`}>
                  <Delta value={successDelta === null ? null : Math.round(successDelta * 1000) / 10} unit="score" />%
                </p>
                <p className="text-xs text-muted-foreground">percentage points</p>
              </CardContent>
            </Card>
          </section>

          <Card>
            <CardHeader>
              <CardTitle>Metric diff</CardTitle>
              <CardDescription>
                Positive deltas mean improvement, including for lower-is-better latency.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Metric</TableHead>
                    <TableHead>Baseline</TableHead>
                    <TableHead>Candidate</TableHead>
                    <TableHead>Delta</TableHead>
                    <TableHead>Verdict</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {comparison.rows.map((row) => (
                    <TableRow key={row.key}>
                      <TableCell>
                        <p className="font-medium">{row.name}</p>
                        <p className="text-xs capitalize text-muted-foreground">{row.category}</p>
                      </TableCell>
                      <TableCell className="font-mono text-sm">
                        {formatScore(row.baseline, row.unit)}
                      </TableCell>
                      <TableCell className="font-mono text-sm">
                        {formatScore(row.candidate, row.unit)}
                      </TableCell>
                      <TableCell className="font-mono text-sm">
                        <Delta value={row.delta} unit={row.unit} />
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant={
                            row.verdict === "improved"
                              ? "success"
                              : row.verdict === "regressed"
                                ? "destructive"
                                : "secondary"
                          }
                        >
                          {row.verdict}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </>
      )}

      {runs.length < 2 && (
        <Card>
          <CardContent className="flex flex-col items-center gap-3 py-12 text-center">
            <GitCompare className="size-8 text-muted-foreground" />
            <p className="font-medium">At least two completed runs are needed</p>
            <p className="max-w-sm text-sm text-muted-foreground">
              Run the same dataset twice with different targets or prompts to compare results.
            </p>
            <Button asChild size="sm">
              <Link href="/datasets">Open a dataset</Link>
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
