# Veridra

Agentic evaluation harness for production RAG and tool workflows.

Veridra lets you define a labelled dataset, point it at an agent, run a repeatable evaluation,
inspect per-case traces, and compare runs before shipping a change. It runs out of the box with a
deterministic mock agent — no API keys or external services required.

## Features

- **Datasets** — labelled cases with expected answers, expected retrieved contexts and expected
  tool calls (including arguments).
- **Targets** — provider-agnostic interface with three built-in adapters:
  - `mock`: deterministic RAG + tool agent (default, zero configuration)
  - `openai`: any OpenAI-compatible chat completions API
  - `http`: your own agent endpoint with a small JSON response contract
- **Evaluation engine** — ten deterministic scorers covering answer quality, RAG grounding,
  tool selection/arguments/trajectory, a weighted task-success composite and latency.
- **Runs & traces** — asynchronous execution with live progress, per-case results, score details
  and full LLM/retrieval/tool traces.
- **Comparison** — baseline vs candidate diff with regression and improvement verdicts.
- **Dashboard** — overview, dataset/target management, run inspection and comparison UI.

## Getting started

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). A demo dataset, mock target and baseline run
are created automatically on first load.

## Environment

All variables are optional; safe defaults are used when they are missing.

| Variable | Default | Purpose |
| --- | --- | --- |
| `NODE_ENV` | `development` | Runtime environment |
| `NEXT_PUBLIC_APP_URL` | `http://localhost:3000` | Public application URL |
| `VERIDRA_DATA_DIR` | `<project>/.veridra` | Directory for the JSON data store |
| `VERIDRA_DEFAULT_MODEL` | `veridra-mock-v1` | Default model name |
| `OPENAI_API_KEY` | — | Enables `openai` targets |
| `OPENAI_BASE_URL` | `https://api.openai.com/v1` | OpenAI-compatible base URL |
| `VERIDRA_TARGET_API_KEY` | — | Bearer token sent to custom `http` targets |

## Project structure

```
src/
  app/
    api/                 # REST routes for datasets, targets, runs and comparison
    datasets/            # dataset list, editor and detail pages
    targets/             # target list and editor pages
    runs/                # run list and trace-inspection pages
    compare/             # baseline vs candidate view
  components/
    datasets|runs|targets|layout|ui/
  lib/
    evaluation/
      providers/         # mock, OpenAI-compatible and HTTP adapters
      compare.ts         # run diffing
      metrics.ts         # metric catalogue
      runner.ts          # run orchestration and aggregation
      scorers.ts         # deterministic metric implementations
    api.ts               # request validation helpers
    storage.ts           # file-backed JSON persistence
    types.ts             # domain model
    validations.ts       # zod schemas shared by API and forms
```

## API

| Method | Path | Description |
| --- | --- | --- |
| `GET` | `/api/health` | Status and entity counts |
| `GET` | `/api/metrics` | Metric catalogue |
| `GET/POST` | `/api/datasets` | List or create datasets |
| `GET/PUT/DELETE` | `/api/datasets/:id` | Read, replace or delete a dataset |
| `GET/POST` | `/api/targets` | List or create targets |
| `GET/PUT/DELETE` | `/api/targets/:id` | Read, replace or delete a target |
| `GET/POST` | `/api/runs` | List or start runs (POST returns `202` immediately) |
| `GET/DELETE` | `/api/runs/:id` | Read or delete a run |
| `POST` | `/api/runs/:id/retry` | Re-run with the same dataset, target and metrics |
| `GET` | `/api/compare?baseline=&candidate=` | Metric-by-metric comparison |

### Custom HTTP target contract

Veridra sends:

```json
{
  "input": "What is your refund policy?",
  "systemPrompt": "...",
  "tools": [{ "name": "search_knowledge_base" }],
  "model": "my-agent",
  "temperature": 0,
  "maxTokens": 1024
}
```

Respond with any of these aliases:

```json
{
  "output": "Refunds are available within 30 days.",
  "contexts": ["refund-policy: Refunds are available within 30 days..."],
  "toolCalls": [{ "name": "search_knowledge_base", "arguments": { "query": "refund" } }],
  "trace": [{ "type": "retrieval", "name": "vector_search", "output": ["refund-policy"] }]
}
```

Accepted aliases: `output|answer|response|text`, `contexts|documents|sources|context`,
`toolCalls|tool_calls|tools_used`. Omitted fields are skipped by the matching scorers.

## Metrics

| Key | Category | Direction | Default threshold |
| --- | --- | --- | --- |
| `answer_correctness` | RAG | higher | 0.70 |
| `answer_relevance` | RAG | higher | 0.60 |
| `context_recall` | RAG | higher | 0.70 |
| `context_precision` | RAG | higher | 0.60 |
| `faithfulness` | RAG | higher | 0.70 |
| `tool_selection_accuracy` | Tools | higher | 0.70 |
| `tool_arguments_accuracy` | Tools | higher | 0.70 |
| `tool_trajectory_accuracy` | Tools | higher | 0.70 |
| `task_success` | Agent | higher | 0.70 |
| `latency_ms` | Efficiency | lower | 5000 ms |

Scorers are deterministic and dependency-free: token-level F1, context overlap, claim support and
ordered tool-sequence comparison. A case passes when every applicable metric meets its threshold;
metrics with missing labels are reported as N/A and skipped rather than penalised.

## Scripts

```bash
npm run dev        # development server (Turbopack)
npm run build      # production build
npm run start      # production server
npm run lint       # eslint
npm run typecheck  # tsc --noEmit
npm run format     # prettier
```
