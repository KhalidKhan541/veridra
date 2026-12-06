import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";

import { TargetForm } from "@/components/targets/target-form";
import { Button } from "@/components/ui/button";
import { getTarget } from "@/lib/storage";

export const dynamic = "force-dynamic";

export default async function EditTargetPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const target = await getTarget(id);
  if (!target) notFound();

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <Button asChild variant="ghost" size="sm" className="mb-3 -ml-3">
          <Link href="/targets">
            <ArrowLeft className="size-4" /> Targets
          </Link>
        </Button>
        <h2 className="text-2xl font-semibold tracking-tight">Edit {target.name}</h2>
      </div>
      <TargetForm initial={target} endpoint={`/api/targets/${target.id}`} />
    </div>
  );
}
