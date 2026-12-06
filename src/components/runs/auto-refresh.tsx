"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

/** Polls the server for live run progress while a run is in flight. */
export function AutoRefresh({ enabled }: { enabled: boolean }) {
  const router = useRouter();

  useEffect(() => {
    if (!enabled) return;
    const interval = setInterval(() => router.refresh(), 1500);
    return () => clearInterval(interval);
  }, [enabled, router]);

  return null;
}
