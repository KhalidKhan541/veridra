import Link from "next/link";
import { ArrowLeft } from "lucide-react";

import { DatasetForm } from "@/components/datasets/dataset-form";
import { Button } from "@/components/ui/button";

export default function NewDatasetPage() {
  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <Button asChild variant="ghost" size="sm" className="mb-3 -ml-3">
          <Link href="/datasets">
            <ArrowLeft className="size-4" /> Datasets
          </Link>
        </Button>
        <h2 className="text-2xl font-semibold tracking-tight">New dataset</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Add labelled cases. Every field you leave blank is skipped by the matching scorer.
        </p>
      </div>
      <DatasetForm endpoint="/api/datasets" />
    </div>
  );
}
