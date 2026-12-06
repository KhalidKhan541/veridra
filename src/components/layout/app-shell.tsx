import type { ReactNode } from "react";

import { Sidebar } from "@/components/layout/sidebar";
import { Badge } from "@/components/ui/badge";

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-background">
      <div className="flex flex-col lg:flex-row">
        <Sidebar />
        <div className="min-w-0 flex-1">
          <header className="sticky top-0 z-10 flex h-16 items-center justify-between border-b border-border bg-background/85 px-5 backdrop-blur sm:px-8">
            <div>
              <h1 className="text-sm font-semibold">Agentic evaluation harness</h1>
              <p className="text-xs text-muted-foreground">
                RAG grounding, tool trajectories and agent reliability
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Badge variant="success" className="hidden sm:inline-flex">
                <span className="mr-1.5 size-1.5 rounded-full bg-success" />
                Ready
              </Badge>
              <Badge variant="outline">v0.1.0</Badge>
            </div>
          </header>
          <main className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-8">{children}</main>
        </div>
      </div>
    </div>
  );
}
