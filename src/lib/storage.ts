import { promises as fs } from "node:fs";
import path from "node:path";

import { env } from "@/config/env";
import { createId, now } from "@/lib/id";
import type { Dataset, EvaluationRun, TargetConfig, TestCase } from "@/lib/types";
import type { DatasetInput, RunInput, TargetInput } from "@/lib/validations";

type CollectionName = "datasets" | "targets" | "runs";

const dataDir = env.VERIDRA_DATA_DIR
  ? path.resolve(env.VERIDRA_DATA_DIR)
  : path.join(process.cwd(), ".veridra");

/** Per-collection promise chain: serializes read-modify-write operations. */
const locks = new Map<CollectionName, Promise<unknown>>();

function withLock<T>(name: CollectionName, operation: () => Promise<T>): Promise<T> {
  const previous = locks.get(name) ?? Promise.resolve();
  const next = previous.then(operation, operation);
  locks.set(
    name,
    next.then(
      () => undefined,
      () => undefined
    )
  );
  return next;
}

function filePath(name: CollectionName): string {
  return path.join(dataDir, `${name}.json`);
}

function isNotFound(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code?: string }).code === "ENOENT"
  );
}

async function readCollection<T extends { id: string }>(name: CollectionName): Promise<T[]> {
  try {
    const raw = await fs.readFile(filePath(name), "utf8");
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as T[]) : [];
  } catch (error) {
    if (isNotFound(error)) return [];
    throw error;
  }
}

async function writeCollection<T extends { id: string }>(
  name: CollectionName,
  values: T[]
): Promise<void> {
  await fs.mkdir(dataDir, { recursive: true });
  await fs.writeFile(filePath(name), `${JSON.stringify(values, null, 2)}\n`, "utf8");
}

async function list<T extends { id: string }>(name: CollectionName): Promise<T[]> {
  return withLock(name, () => readCollection<T>(name));
}

async function get<T extends { id: string }>(
  name: CollectionName,
  id: string
): Promise<T | null> {
  return withLock(name, async () => {
    const all = await readCollection<T>(name);
    return all.find((item) => item.id === id) ?? null;
  });
}

async function insert<T extends { id: string }>(name: CollectionName, value: T): Promise<T> {
  return withLock(name, async () => {
    const all = await readCollection<T>(name);
    all.unshift(value);
    await writeCollection(name, all);
    return value;
  });
}

async function replace<T extends { id: string }>(
  name: CollectionName,
  id: string,
  updater: (current: T) => T
): Promise<T | null> {
  return withLock(name, async () => {
    const all = await readCollection<T>(name);
    const index = all.findIndex((item) => item.id === id);
    if (index === -1) return null;
    const updated = updater(all[index]);
    all[index] = updated;
    await writeCollection(name, all);
    return updated;
  });
}

async function remove(name: CollectionName, id: string): Promise<boolean> {
  return withLock(name, async () => {
    const all = await readCollection<{ id: string }>(name);
    const filtered = all.filter((item) => item.id !== id);
    if (filtered.length === all.length) return false;
    await writeCollection(name, filtered);
    return true;
  });
}

function toTestCase(input: DatasetInput["cases"][number]): TestCase {
  return {
    id: input.id || createId("case"),
    input: input.input,
    expectedOutput: input.expectedOutput || undefined,
    expectedContexts: input.expectedContexts.filter(Boolean),
    expectedTools: input.expectedTools.filter(Boolean),
    expectedToolCalls: input.expectedToolCalls,
    metadata: input.metadata,
  };
}

function emptySummary(total: number): EvaluationRun["summary"] {
  return {
    totalCases: total,
    passedCases: 0,
    failedCases: 0,
    successRate: 0,
    averageScore: 0,
    p50LatencyMs: 0,
    p95LatencyMs: 0,
    totalLatencyMs: 0,
  };
}

/* ---------------------------------- Datasets --------------------------------- */

export const listDatasets = () => list<Dataset>("datasets");
export const getDataset = (id: string) => get<Dataset>("datasets", id);

export async function createDataset(input: DatasetInput): Promise<Dataset> {
  const timestamp = now();
  return insert("datasets", {
    id: createId("ds"),
    name: input.name,
    description: input.description || undefined,
    tags: input.tags.filter(Boolean),
    cases: input.cases.map(toTestCase),
    createdAt: timestamp,
    updatedAt: timestamp,
  });
}

export async function updateDataset(id: string, input: DatasetInput): Promise<Dataset | null> {
  return replace<Dataset>("datasets", id, (current) => ({
    ...current,
    name: input.name,
    description: input.description || undefined,
    tags: input.tags.filter(Boolean),
    cases: input.cases.map(toTestCase),
    updatedAt: now(),
  }));
}

export const deleteDataset = (id: string) => remove("datasets", id);

/* ---------------------------------- Targets ---------------------------------- */

export const listTargets = () => list<TargetConfig>("targets");
export const getTarget = (id: string) => get<TargetConfig>("targets", id);

export async function createTarget(input: TargetInput): Promise<TargetConfig> {
  const timestamp = now();
  return insert("targets", {
    id: createId("target"),
    name: input.name,
    description: input.description || undefined,
    provider: input.provider,
    model: input.model || undefined,
    endpoint: input.endpoint || undefined,
    systemPrompt: input.systemPrompt || undefined,
    tools: input.tools.filter((tool) => tool.name.trim()),
    temperature: input.temperature,
    maxTokens: input.maxTokens,
    createdAt: timestamp,
    updatedAt: timestamp,
  });
}

export async function updateTarget(id: string, input: TargetInput): Promise<TargetConfig | null> {
  return replace<TargetConfig>("targets", id, (current) => ({
    ...current,
    name: input.name,
    description: input.description || undefined,
    provider: input.provider,
    model: input.model || undefined,
    endpoint: input.endpoint || undefined,
    systemPrompt: input.systemPrompt || undefined,
    tools: input.tools.filter((tool) => tool.name.trim()),
    temperature: input.temperature,
    maxTokens: input.maxTokens,
    updatedAt: now(),
  }));
}

export const deleteTarget = (id: string) => remove("targets", id);

/* ----------------------------------- Runs ------------------------------------ */

export const listRuns = () => list<EvaluationRun>("runs");
export const getRun = (id: string) => get<EvaluationRun>("runs", id);

export async function createRun(
  input: RunInput,
  dataset: Dataset,
  target: TargetConfig
): Promise<EvaluationRun> {
  return insert("runs", {
    id: createId("run"),
    name: input.name.trim() || `${dataset.name} → ${target.name}`,
    datasetId: dataset.id,
    datasetName: dataset.name,
    targetId: target.id,
    targetName: target.name,
    metricKeys: input.metricKeys,
    status: "queued",
    createdAt: now(),
    progress: { completed: 0, total: dataset.cases.length },
    results: [],
    metrics: [],
    summary: emptySummary(dataset.cases.length),
  });
}

export async function updateRun(id: string, patch: Partial<EvaluationRun>): Promise<EvaluationRun | null> {
  return replace<EvaluationRun>("runs", id, (current) => ({ ...current, ...patch }));
}

export const deleteRun = (id: string) => remove("runs", id);
