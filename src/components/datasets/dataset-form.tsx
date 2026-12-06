"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Controller, useFieldArray, useForm } from "react-hook-form";
import { Plus, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { Dataset, ToolCall } from "@/lib/types";
import { datasetInputSchema, type DatasetInput } from "@/lib/validations";

function defaultValues(initial?: Dataset): DatasetInput {
  return {
    name: initial?.name ?? "",
    description: initial?.description ?? "",
    tags: initial?.tags ?? [],
    cases: initial?.cases.length
      ? initial.cases.map((testCase) => ({
          id: testCase.id,
          input: testCase.input,
          expectedOutput: testCase.expectedOutput ?? "",
          expectedContexts: testCase.expectedContexts ?? [],
          expectedTools: testCase.expectedTools ?? [],
          expectedToolCalls: testCase.expectedToolCalls ?? [],
          metadata: testCase.metadata ?? {},
        }))
      : [
          {
            input: "",
            expectedOutput: "",
            expectedContexts: [],
            expectedTools: [],
            expectedToolCalls: [],
            metadata: {},
          },
        ],
  };
}

function ListInput({
  value,
  onChange,
  placeholder,
}: {
  value: string[];
  onChange: (value: string[]) => void;
  placeholder?: string;
}) {
  const [text, setText] = useState(value.join(", "));

  return (
    <Input
      value={text}
      placeholder={placeholder}
      onChange={(event) => {
        const next = event.target.value;
        setText(next);
        onChange(
          next
            .split(",")
            .map((item) => item.trim())
            .filter(Boolean)
        );
      }}
    />
  );
}

function JsonToolCallsInput({
  value,
  onChange,
}: {
  value: ToolCall[];
  onChange: (value: ToolCall[]) => void;
}) {
  const [text, setText] = useState(JSON.stringify(value ?? []));
  const [invalid, setInvalid] = useState(false);

  return (
    <div className="space-y-1">
      <Textarea
        className="min-h-[72px] font-mono text-xs"
        value={text}
        onChange={(event) => {
          const next = event.target.value;
          setText(next);
          try {
            const parsed: unknown = JSON.parse(next || "[]");
            if (Array.isArray(parsed)) {
              setInvalid(false);
              onChange(parsed as ToolCall[]);
            } else {
              setInvalid(true);
            }
          } catch {
            setInvalid(true);
          }
        }}
      />
      {invalid && <p className="text-xs text-destructive">Enter a JSON array of tool calls.</p>}
    </div>
  );
}

export function DatasetForm({
  initial,
  endpoint,
}: {
  initial?: Dataset;
  endpoint: string;
}) {
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { control, register, handleSubmit } = useForm<DatasetInput>({
    defaultValues: defaultValues(initial),
  });
  const { fields, append, remove } = useFieldArray({ control, name: "cases" });

  const onSubmit = async (values: DatasetInput) => {
    setError(null);
    const parsed = datasetInputSchema.safeParse(values);
    if (!parsed.success) {
      setError(
        parsed.error.issues
          .map((issue) => `${issue.path.join(".") || "form"}: ${issue.message}`)
          .join("\n")
      );
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch(endpoint, {
        method: initial ? "PUT" : "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(parsed.data),
      });
      const payload = (await response.json()) as { dataset?: Dataset; error?: string };
      if (!response.ok || !payload.dataset) {
        setError(payload.error ?? "Could not save the dataset.");
        return;
      }
      router.push(`/datasets/${payload.dataset.id}`);
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Network error");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Dataset details</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="name">Name</Label>
            <Input id="name" placeholder="Support FAQ · RAG gold set" {...register("name")} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="description">Description</Label>
            <Textarea
              id="description"
              placeholder="What does this dataset measure?"
              {...register("description")}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="tags">Tags (comma separated)</Label>
            <Controller
              control={control}
              name="tags"
              render={({ field }) => (
                <Input
                  id="tags"
                  placeholder="rag, support, production"
                  value={field.value.join(", ")}
                  onChange={(event) =>
                    field.onChange(
                      event.target.value
                        .split(",")
                        .map((tag) => tag.trim())
                        .filter(Boolean)
                    )
                  }
                />
              )}
            />
          </div>
        </CardContent>
      </Card>

      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold">Test cases</h2>
          <p className="text-sm text-muted-foreground">
            Label the answer, retrieved documents and tool calls you expect.
          </p>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() =>
            append({
              input: "",
              expectedOutput: "",
              expectedContexts: [],
              expectedTools: [],
              expectedToolCalls: [],
              metadata: {},
            })
          }
        >
          <Plus className="size-4" /> Add case
        </Button>
      </div>

      {fields.map((field, index) => (
        <Card key={field.id}>
          <CardHeader className="flex flex-row items-center justify-between py-4">
            <CardTitle className="text-base">Case {index + 1}</CardTitle>
            {fields.length > 1 && (
              <Button type="button" variant="ghost" size="icon" onClick={() => remove(index)}>
                <Trash2 className="size-4 text-destructive" />
              </Button>
            )}
          </CardHeader>
          <CardContent className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label>Input</Label>
              <Textarea
                placeholder="What is your refund policy?"
                {...register(`cases.${index}.input`)}
              />
            </div>
            <div className="space-y-2">
              <Label>Expected answer</Label>
              <Textarea
                placeholder="Refunds are available within 30 days..."
                {...register(`cases.${index}.expectedOutput`)}
              />
            </div>
            <div className="space-y-2">
              <Label>Expected contexts (comma separated)</Label>
              <Controller
                control={control}
                name={`cases.${index}.expectedContexts`}
                render={({ field: arrayField }) => (
                  <ListInput
                    value={arrayField.value}
                    onChange={arrayField.onChange}
                    placeholder="refund-policy, refunds are available..."
                  />
                )}
              />
            </div>
            <div className="space-y-2">
              <Label>Expected tools (comma separated, in order)</Label>
              <Controller
                control={control}
                name={`cases.${index}.expectedTools`}
                render={({ field: arrayField }) => (
                  <ListInput
                    value={arrayField.value}
                    onChange={arrayField.onChange}
                    placeholder="search_knowledge_base, lookup_order"
                  />
                )}
              />
            </div>
            <div className="space-y-2 md:col-span-2">
              <Label>Expected tool calls with arguments (JSON, optional)</Label>
              <Controller
                control={control}
                name={`cases.${index}.expectedToolCalls`}
                render={({ field: toolField }) => (
                  <JsonToolCallsInput
                    value={toolField.value}
                    onChange={toolField.onChange}
                  />
                )}
              />
            </div>
          </CardContent>
        </Card>
      ))}

      {error && (
        <div className="whitespace-pre-wrap rounded-lg border border-destructive/40 bg-destructive/10 p-4 text-sm text-destructive">
          {error}
        </div>
      )}

      <div className="flex justify-end gap-3">
        <Button type="button" variant="ghost" onClick={() => router.back()}>
          Cancel
        </Button>
        <Button type="submit" disabled={submitting}>
          {submitting ? "Saving..." : initial ? "Save changes" : "Create dataset"}
        </Button>
      </div>
    </form>
  );
}
