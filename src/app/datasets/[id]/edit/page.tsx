import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";

import { DatasetForm } from "@/components/datasets/dataset-form";
import { Button } from "@/components/ui/button";
import { getDataset } from "@/lib/storage";

export const dynamic = "force-dynamic";

export default async function EditDatasetPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const dataset = await getDataset(id);
  if (!dataset) notFound();

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <Button asChild variant="ghost" size="sm" className="mb-3 -ml-3">
          <Link href={`/datasets/${dataset.id}`}>
            <ArrowLeft className="size-4" /> Dataset
          </Link>
        </Button>
        <h2 className="text-2xl font-semibold tracking-tight">Edit dataset</h2>
        <p className="mt-1 text-sm text-muted-foreground">Update the cases and expected labels.</p>
      </div>
      <DatasetForm initial={dataset} endpoint={`/api/datasets/${dataset.id}`} />
    </div>
  );
}
