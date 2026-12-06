"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Bot,
  Database,
  GitCompare,
  LayoutDashboard,
  PlayCircle,
  ShieldCheck,
} from "lucide-react";

import { cn } from "@/lib/utils";

const links = [
  { href: "/", label: "Overview", icon: LayoutDashboard },
  { href: "/datasets", label: "Datasets", icon: Database },
  { href: "/targets", label: "Targets", icon: Bot },
  { href: "/runs", label: "Evaluations", icon: PlayCircle },
  { href: "/compare", label: "Compare", icon: GitCompare },
];

export function Sidebar() {
  const pathname = usePathname();

  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname.startsWith(href);

  return (
    <aside className="shrink-0 border-b border-border bg-card/60 lg:min-h-screen lg:w-60 lg:border-b-0 lg:border-r">
      <div className="flex items-center gap-2 px-5 py-5">
        <div className="flex size-9 items-center justify-center rounded-lg bg-primary/15 text-primary">
          <ShieldCheck className="size-5" />
        </div>
        <div>
          <p className="text-sm font-semibold tracking-tight">Veridra</p>
          <p className="text-[11px] text-muted-foreground">Evaluation harness</p>
        </div>
      </div>

      <nav className="flex gap-1 overflow-x-auto px-3 pb-3 lg:flex-col lg:px-3 lg:pb-6">
        {links.map((link) => {
          const Icon = link.icon;
          return (
            <Link
              key={link.href}
              href={link.href}
              className={cn(
                "flex shrink-0 items-center gap-2.5 rounded-md px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground",
                isActive(link.href) && "bg-primary/10 text-primary hover:bg-primary/15 hover:text-primary"
              )}
            >
              <Icon className="size-4" />
              {link.label}
            </Link>
          );
        })}
      </nav>

      <div className="hidden px-5 lg:block">
        <div className="rounded-lg border border-border bg-background/60 p-3">
          <p className="text-xs font-medium">Local workspace</p>
          <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
            Datasets, targets and runs are stored in <code className="font-mono">.veridra/</code>.
          </p>
        </div>
      </div>
    </aside>
  );
}
