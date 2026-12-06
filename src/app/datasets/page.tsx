import Link from "next/link";
import { Database, Plus } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { formatDate } from "@/lib/format";
import { ensureSeeded } from "@/lib/seed";
import { listDatasets } from "@/lib/storage";

export const dynamic = "force-dynamic";

export default async function DatasetsPage() {
  await ensureSeeded();
  const datasets = await listDatasets();

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight">Datasets</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Gold sets that define what a correct agent response looks like.
          </p>
        </div>
        <Button asChild>
          <Link href="/datasets/new">
            <Plus className="size-4" /> New dataset
          </Link>
        </Button>
      </div>

      {datasets.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center gap-3 py-16 text-center">
            <Database className="size-8 text-muted-foreground" />
            <p className="font-medium">No datasets yet</p>
            <p className="max-w-sm text-sm text-muted-foreground">
              Create a dataset with labelled inputs, expected answers, contexts and tool calls.
            </p>
            <Button asChild size="sm">
              <Link href="/datasets/new">Create one</Link>
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {datasets.map((dataset) => (
            <Link key={dataset.id} href={`/datasets/${dataset.id}`} className="group">
              <Card className="h-full transition-colors group-hover:border-primary/50">
                <CardHeader>
                  <CardTitle className="text-lg">{dataset.name}</CardTitle>
                  <CardDescription className="line-clamp-2">
                    {dataset.description || "No description provided."}
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex flex-wrap gap-1.5">
                    {dataset.tags.map((tag) => (
                      <Badge key={tag} variant="secondary">{tag}</Badge>
                    ))}
                    <Badge variant="outline">{dataset.cases.length} cases</Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Updated {formatDate(dataset.updatedAt)}
                  </p>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
