import { Badge } from "@/components/ui/badge";
import type { RunStatus } from "@/lib/types";

export function StatusBadge({ status }: { status: RunStatus }) {
  const variant =
    status === "completed"
      ? "success"
      : status === "failed"
        ? "destructive"
        : status === "running"
          ? "default"
          : "secondary";

  return <Badge variant={variant} className="capitalize">{status}</Badge>;
}
