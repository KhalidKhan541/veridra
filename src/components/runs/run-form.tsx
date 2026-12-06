"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Play } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { MetricDefinition, TargetConfig } from "@/lib/types";

const DEFAULT_METRICS = [
  "answer_correctness",
  "answer_relevance",
  "context_recall",
  "context_precision",
  "faithfulness",
  "tool_selection_accuracy",
  "task_success",
  "latency_ms",
];

export function RunForm({
  datasetId,
  targets,
  metrics,
}: {
  datasetId: string;
  targets: TargetConfig[];
  metrics: MetricDefinition[];
}) {
  const router = useRouter();
  const [targetId, setTargetId] = useState(targets[0]?.id ?? "");
  const [selected, setSelected] = useState<string[]>(DEFAULT_METRICS);
  const [name, setName] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const toggle = (key: string) => {
    setSelected((current) =>
      current.includes(key) ? current.filter((item) => item !== key) : [...current, key]
    );
  };

  const submit = async () => {
    setError(null);
    if (!targetId || selected.length === 0) {
      setError("Select a target and at least one metric.");
      return;
    }
    setSubmitting(true);
    try {
      const response = await fetch("/api/runs", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ name, datasetId, targetId, metricKeys: selected }),
      });
      const payload = (await response.json()) as { run?: { id: string }; error?: string };
      if (!response.ok || !payload.run) {
        setError(payload.error ?? "Could not start the evaluation.");
        return;
      }
      router.push(`/runs/${payload.run.id}`);
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Network error");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Launch an evaluation</CardTitle>
        <CardDescription>Choose the agent to test and the metrics to compute.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="run-name">Run name (optional)</Label>
            <Input
              id="run-name"
              placeholder="Baseline before prompt change"
              value={name}
              onChange={(event) => setName(event.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="target">Target</Label>
            <select
              id="target"
              value={targetId}
              onChange={(event) => setTargetId(event.target.value)}
              className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {targets.length === 0 && <option value="">No targets available</option>}
              {targets.map((target) => (
                <option key={target.id} value={target.id}>
                  {target.name} ({target.provider})
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="space-y-2">
          <Label>Metrics</Label>
          <div className="grid gap-2 sm:grid-cols-2">
            {metrics.map((metric) => (
              <label
                key={metric.key}
                className="flex cursor-pointer items-start gap-2 rounded-md border border-border p-3 text-sm hover:bg-muted/40"
              >
                <input
                  type="checkbox"
                  className="mt-0.5 size-4 accent-[hsl(var(--primary))]"
                  checked={selected.includes(metric.key)}
                  onChange={() => toggle(metric.key)}
                />
                <span>
                  <span className="block font-medium">{metric.name}</span>
                  <span className="block text-xs text-muted-foreground">{metric.description}</span>
                </span>
              </label>
            ))}
          </div>
        </div>

        {error && <p className="text-sm text-destructive">{error}</p>}

        <div className="flex justify-end">
          <Button onClick={submit} disabled={submitting || targets.length === 0}>
            <Play className="size-4" />
            {submitting ? "Starting..." : "Run evaluation"}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
