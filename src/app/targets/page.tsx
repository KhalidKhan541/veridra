import Link from "next/link";
import { Bot, Plus } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ensureSeeded } from "@/lib/seed";
import { listTargets } from "@/lib/storage";

export const dynamic = "force-dynamic";

export default async function TargetsPage() {
  await ensureSeeded();
  const targets = await listTargets();

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight">Targets</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Agents and pipelines that evaluations run against.
          </p>
        </div>
        <Button asChild>
          <Link href="/targets/new">
            <Plus className="size-4" /> New target
          </Link>
        </Button>
      </div>

      {targets.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center gap-3 py-16 text-center">
            <Bot className="size-8 text-muted-foreground" />
            <p className="font-medium">No targets yet</p>
            <p className="max-w-sm text-sm text-muted-foreground">
              Add a mock agent, an OpenAI-compatible model or your own HTTP endpoint.
            </p>
            <Button asChild size="sm">
              <Link href="/targets/new">Create one</Link>
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {targets.map((target) => (
            <Card key={target.id}>
              <CardHeader>
                <div className="flex items-center justify-between gap-2">
                  <CardTitle className="text-lg">{target.name}</CardTitle>
                  <Badge variant="default" className="capitalize">{target.provider}</Badge>
                </div>
                <CardDescription className="line-clamp-2">
                  {target.description || "No description provided."}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex flex-wrap gap-1.5">
                  {target.model && <Badge variant="outline" className="font-mono">{target.model}</Badge>}
                  <Badge variant="outline">{target.tools.length} tools</Badge>
                </div>
                {target.endpoint && (
                  <p className="truncate font-mono text-xs text-muted-foreground">
                    {target.endpoint}
                  </p>
                )}
                <div className="flex gap-2">
                  <Button asChild variant="outline" size="sm">
                    <Link href={`/targets/${target.id}/edit`}>Edit</Link>
                  </Button>
                  <Button asChild variant="ghost" size="sm">
                    <Link href="/datasets">Evaluate</Link>
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
