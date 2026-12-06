"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { RotateCcw } from "lucide-react";

import { Button } from "@/components/ui/button";

export function RetryButton({ runId, compact = true }: { runId: string; compact?: boolean }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  const retry = async () => {
    setLoading(true);
    try {
      const response = await fetch(`/api/runs/${runId}/retry`, { method: "POST" });
      const payload = (await response.json()) as { run?: { id: string }; error?: string };
      if (response.ok && payload.run) {
        router.push(`/runs/${payload.run.id}`);
        router.refresh();
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <Button variant="outline" size={compact ? "sm" : "default"} onClick={retry} disabled={loading}>
      <RotateCcw className="size-4" />
      {loading ? "Retrying..." : "Retry"}
    </Button>
  );
}
