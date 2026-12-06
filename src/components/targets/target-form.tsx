"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { ProviderKind, TargetConfig, ToolDefinition } from "@/lib/types";

const TOOL_EXAMPLE: ToolDefinition[] = [
  {
    name: "search_knowledge_base",
    description: "Search internal documentation",
    parameters: { type: "object", properties: { query: { type: "string" } } },
  },
];

export function TargetForm({
  initial,
  endpoint,
}: {
  initial?: TargetConfig;
  endpoint: string;
}) {
  const router = useRouter();
  const [name, setName] = useState(initial?.name ?? "");
  const [description, setDescription] = useState(initial?.description ?? "");
  const [provider, setProvider] = useState<ProviderKind>(initial?.provider ?? "mock");
  const [model, setModel] = useState(initial?.model ?? "");
  const [targetEndpoint, setTargetEndpoint] = useState(initial?.endpoint ?? "");
  const [systemPrompt, setSystemPrompt] = useState(initial?.systemPrompt ?? "");
  const [toolsText, setToolsText] = useState(
    JSON.stringify(initial?.tools?.length ? initial.tools : TOOL_EXAMPLE, null, 2)
  );
  const [temperature, setTemperature] = useState(initial?.temperature ?? 0);
  const [maxTokens, setMaxTokens] = useState(initial?.maxTokens ?? 1024);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async () => {
    setError(null);
    let tools: ToolDefinition[];
    try {
      const parsed: unknown = JSON.parse(toolsText || "[]");
      if (!Array.isArray(parsed)) throw new Error("Tools must be a JSON array.");
      tools = parsed as ToolDefinition[];
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Invalid tool definitions.");
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch(endpoint, {
        method: initial ? "PUT" : "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          name,
          description,
          provider,
          model,
          endpoint: targetEndpoint,
          systemPrompt,
          tools,
          temperature,
          maxTokens,
        }),
      });
      const payload = (await response.json()) as {
        target?: TargetConfig;
        error?: string;
        issues?: Array<{ path: string; message: string }>;
      };
      if (!response.ok || !payload.target) {
        setError(
          payload.issues?.map((issue) => `${issue.path}: ${issue.message}`).join("\n") ??
            payload.error ??
            "Could not save the target."
        );
        return;
      }
      router.push(`/targets`);
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Network error");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Target configuration</CardTitle>
        <CardDescription>
          Veridra calls targets through a provider-agnostic interface. The mock provider needs no
          credentials.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="target-name">Name</Label>
            <Input id="target-name" value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="provider">Provider</Label>
            <select
              id="provider"
              value={provider}
              onChange={(event) => setProvider(event.target.value as ProviderKind)}
              className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <option value="mock">Mock (deterministic, no keys)</option>
              <option value="openai">OpenAI-compatible chat API</option>
              <option value="http">Custom HTTP agent</option>
            </select>
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="target-description">Description</Label>
          <Input
            id="target-description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="model">Model</Label>
            <Input
              id="model"
              placeholder="gpt-4o-mini"
              value={model}
              onChange={(e) => setModel(e.target.value)}
            />
            <p className="text-xs text-muted-foreground">Required for OpenAI-compatible targets.</p>
          </div>
          <div className="space-y-2">
            <Label htmlFor="endpoint">Endpoint URL</Label>
            <Input
              id="endpoint"
              placeholder="https://my-agent.example.com/evaluate"
              value={targetEndpoint}
              onChange={(e) => setTargetEndpoint(e.target.value)}
            />
            <p className="text-xs text-muted-foreground">Required for custom HTTP targets.</p>
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="system-prompt">System prompt</Label>
          <Textarea
            id="system-prompt"
            value={systemPrompt}
            onChange={(e) => setSystemPrompt(e.target.value)}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="tools">Tools (JSON array)</Label>
          <Textarea
            id="tools"
            className="min-h-[140px] font-mono text-xs"
            value={toolsText}
            onChange={(e) => setToolsText(e.target.value)}
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="temperature">Temperature</Label>
            <Input
              id="temperature"
              type="number"
              step="0.1"
              min="0"
              max="2"
              value={temperature}
              onChange={(e) => setTemperature(Number(e.target.value))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="max-tokens">Max tokens</Label>
            <Input
              id="max-tokens"
              type="number"
              min="1"
              value={maxTokens}
              onChange={(e) => setMaxTokens(Number(e.target.value))}
            />
          </div>
        </div>

        {error && (
          <div className="whitespace-pre-wrap rounded-lg border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">
            {error}
          </div>
        )}

        <div className="flex justify-end gap-3">
          <Button type="button" variant="ghost" onClick={() => router.back()}>
            Cancel
          </Button>
          <Button onClick={submit} disabled={submitting}>
            {submitting ? "Saving..." : initial ? "Save target" : "Create target"}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
