import Link from "next/link";
import { ArrowLeft } from "lucide-react";

import { TargetForm } from "@/components/targets/target-form";
import { Button } from "@/components/ui/button";

export default function NewTargetPage() {
  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <Button asChild variant="ghost" size="sm" className="mb-3 -ml-3">
          <Link href="/targets">
            <ArrowLeft className="size-4" /> Targets
          </Link>
        </Button>
        <h2 className="text-2xl font-semibold tracking-tight">New target</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Configure the agent under test. API keys are read from the server environment, never from
          the browser.
        </p>
      </div>
      <TargetForm endpoint="/api/targets" />
    </div>
  );
}
