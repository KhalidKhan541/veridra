import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Pencil } from "lucide-react";

import { RunForm } from "@/components/runs/run-form";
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
import { formatDate } from "@/lib/format";
import { METRICS } from "@/lib/evaluation/metrics";
import { ensureSeeded } from "@/lib/seed";
import { getDataset, listTargets } from "@/lib/storage";

export const dynamic = "force-dynamic";

export default async function DatasetDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await ensureSeeded();
  const { id } = await params;
  const [dataset, targets] = await Promise.all([getDataset(id), listTargets()]);
  if (!dataset) notFound();

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <Button asChild variant="ghost" size="sm" className="mb-3 -ml-3">
            <Link href="/datasets">
              <ArrowLeft className="size-4" /> Datasets
            </Link>
          </Button>
          <h2 className="text-2xl font-semibold tracking-tight">{dataset.name}</h2>
          <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
            {dataset.description || "No description provided."}
          </p>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {dataset.tags.map((tag) => (
              <Badge key={tag} variant="secondary">{tag}</Badge>
            ))}
            <Badge variant="outline">{dataset.cases.length} cases</Badge>
            <Badge variant="outline">Updated {formatDate(dataset.updatedAt)}</Badge>
          </div>
        </div>
        <Button asChild variant="outline">
          <Link href={`/datasets/${dataset.id}/edit`}>
            <Pencil className="size-4" /> Edit dataset
          </Link>
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Labelled cases</CardTitle>
          <CardDescription>Expected values used by the deterministic scorers.</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-10">#</TableHead>
                <TableHead>Input</TableHead>
                <TableHead>Expected answer</TableHead>
                <TableHead>Tools</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {dataset.cases.map((testCase, index) => (
                <TableRow key={testCase.id}>
                  <TableCell className="text-muted-foreground">{index + 1}</TableCell>
                  <TableCell className="max-w-sm align-top text-sm">{testCase.input}</TableCell>
                  <TableCell className="max-w-sm align-top text-xs text-muted-foreground">
                    {testCase.expectedOutput || "—"}
                  </TableCell>
                  <TableCell className="align-top">
                    <div className="flex flex-wrap gap-1">
                      {testCase.expectedTools.length === 0 && <span className="text-xs text-muted-foreground">—</span>}
                      {testCase.expectedTools.map((tool) => (
                        <Badge key={tool} variant="outline" className="font-mono text-[10px]">
                          {tool}
                        </Badge>
                      ))}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <RunForm datasetId={dataset.id} targets={targets} metrics={METRICS} />
    </div>
  );
}
