"use client";

import { useState } from "react";
import { ChevronDown, ChevronRight } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { TableCell, TableRow } from "@/components/ui/table";
import { formatDuration, formatScore, titleCase } from "@/lib/format";
import type { CaseResult } from "@/lib/types";

export function CaseResultRow({ result, index }: { result: CaseResult; index: number }) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <TableRow className="cursor-pointer" onClick={() => setOpen((value) => !value)}>
        <TableCell className="w-10 text-muted-foreground">
          {open ? <ChevronDown className="size-4" /> : <ChevronRight className="size-4" />}
        </TableCell>
        <TableCell className="w-10 text-xs text-muted-foreground">{index + 1}</TableCell>
        <TableCell className="max-w-sm align-top text-sm">{result.input}</TableCell>
        <TableCell className="align-top">
          <Badge variant={result.passed ? "success" : "destructive"}>
            {result.passed ? "Passed" : "Failed"}
          </Badge>
          {result.error && (
            <p className="mt-1 max-w-xs truncate text-xs text-destructive" title={result.error}>
              {result.error}
            </p>
          )}
        </TableCell>
        <TableCell className="font-mono text-xs text-muted-foreground">
          {formatDuration(result.latencyMs)}
        </TableCell>
      </TableRow>

      {open && (
        <TableRow>
          <TableCell colSpan={5} className="bg-muted/20 p-5">
            <div className="grid gap-5 lg:grid-cols-2">
              <div className="space-y-4">
                <div>
                  <p className="mb-1 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Input
                  </p>
                  <p className="text-sm">{result.input}</p>
                </div>
                <div>
                  <p className="mb-1 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Actual output
                  </p>
                  <p className="rounded-md border border-border bg-background p-3 text-sm">
                    {result.output || "—"}
                  </p>
                </div>
                <div>
                  <p className="mb-1 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Expected output
                  </p>
                  <p className="rounded-md border border-border bg-background p-3 text-sm text-muted-foreground">
                    {result.expectedOutput || "—"}
                  </p>
                </div>
                <div>
                  <p className="mb-1 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Retrieved context
                  </p>
                  {result.contexts.length === 0 ? (
                    <p className="text-sm text-muted-foreground">None</p>
                  ) : (
                    <ul className="space-y-1">
                      {result.contexts.map((context, contextIndex) => (
                        <li
                          key={`${context}-${contextIndex}`}
                          className="rounded-md border border-border bg-background p-2 text-xs"
                        >
                          {context}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
                <div>
                  <p className="mb-1 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Tool calls
                  </p>
                  {result.toolCalls.length === 0 ? (
                    <p className="text-sm text-muted-foreground">None</p>
                  ) : (
                    <div className="flex flex-wrap gap-1.5">
                      {result.toolCalls.map((call, callIndex) => (
                        <Badge key={`${call.name}-${callIndex}`} variant="outline" className="font-mono">
                          {call.name}({JSON.stringify(call.arguments)})
                        </Badge>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div className="space-y-4">
                <div>
                  <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Scores
                  </p>
                  <div className="space-y-1.5">
                    {result.metrics.map((metric) => {
                      const unit = metric.key === "latency_ms" ? "ms" : "score";
                      return (
                        <div
                          key={metric.key}
                          className="flex items-center justify-between gap-3 rounded-md border border-border bg-background px-3 py-2"
                        >
                          <div className="min-w-0">
                            <p className="text-sm">{titleCase(metric.key)}</p>
                            {metric.details && (
                              <p className="truncate text-xs text-muted-foreground" title={metric.details}>
                                {metric.details}
                              </p>
                            )}
                          </div>
                          <div className="flex shrink-0 items-center gap-2">
                            <span className="font-mono text-sm">
                              {formatScore(metric.score, unit)}
                            </span>
                            <Badge
                              variant={
                                metric.score === null
                                  ? "secondary"
                                  : metric.passed
                                    ? "success"
                                    : "destructive"
                              }
                            >
                              {metric.score === null ? "N/A" : metric.passed ? "Pass" : "Fail"}
                            </Badge>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Trace ({result.trace.length} events)
                  </p>
                  <ol className="space-y-1.5">
                    {result.trace.map((event) => (
                      <li
                        key={event.id}
                        className="rounded-md border border-border bg-background px-3 py-2 text-xs"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <Badge variant="outline" className="capitalize">
                              {event.type}
                            </Badge>
                            {event.name && <span className="font-mono">{event.name}</span>}
                          </div>
                          {event.latencyMs !== undefined && (
                            <span className="text-muted-foreground">
                              {formatDuration(event.latencyMs)}
                            </span>
                          )}
                        </div>
                        {event.output !== undefined && (
                          <pre className="mt-2 max-h-32 overflow-auto whitespace-pre-wrap font-mono text-[11px] text-muted-foreground">
                            {JSON.stringify(event.output, null, 2)}
                          </pre>
                        )}
                      </li>
                    ))}
                  </ol>
                </div>
              </div>
            </div>
          </TableCell>
        </TableRow>
      )}
    </>
  );
}
