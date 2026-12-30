---
title: 'Prompt Caching and Semantic Caching for Faster, Cheaper LLM Apps'
date: '2026-12-30'
parent: null
order: 19
author: 'Rafiul Refat'
category: 'AI'
section: 'AI'
tags: ['ai', 'llm', 'caching', 'prompt-caching', 'performance', 'cost-optimization']
---

Slash LLM API bills by 50%–90% and cut time-to-first-token using provider prompt caching, exact-match response caching, and vector semantic caches without leaking tenant data.

## Why LLM Latency and Cost Grow Quickly in Production

Every time a user asks a question in an AI documentation assistant or coding copilot, your application often resends the same 6,000-token system prompt, tool definitions, few-shot examples, and reference handbook—paying full input-token pricing and waiting for full prefill computation over and over again.

Three complementary caching layers solve this cleanly, each targeting a different bottleneck.

## Comparing the Three LLM Caching Layers

| Cache Layer | What It Reuses | Cost Savings | Latency Impact | Best For |
| --- | --- | --- | --- | --- |
| **Provider Prompt Caching** | Model KV-cache for identical prompt prefixes | `50% – 90%` off cached input tokens | Much faster Time-to-First-Token (TTFT) | Long system prompts, tool schemas, shared docs, multi-turn chats |
| **Exact-Match Response Cache** | Full LLM response keyed on `(model, promptHash)` | `100%` on hit | `< 5 ms` (Redis lookup) | Classification, extraction, translation, deterministic summaries |
| **Semantic Cache** | Full LLM response matched by high-similarity query embedding | `100%` on hit | `20 – 60 ms` | Public FAQ bots, customer support, repetitive help-desk queries |

## 1. Structuring Prompts for Maximum Provider Prompt Cache Hits

Provider prompt caching (available across Gemini, Anthropic, and OpenAI) caches the **exact static prefix** of your prompt. A single changing character near the top—like putting `Current time: 15:52:04` in line 1 of your system prompt—invalidates the entire cache on every request!

### Order Prompt Blocks from Most Static to Most Dynamic

```text
1. Static system instructions & role rules          [CACHED]
2. Tool / function JSON schemas                     [CACHED]
3. Shared domain knowledge / few-shot examples      [CACHED]
4. Conversation history (previous turns)            [CACHED incrementally]
5. Per-request metadata (timestamp, user query)     [DYNAMIC — ALWAYS LAST]
```

Keep deterministic JSON key ordering when serializing tool schemas and avoid injecting random IDs or timestamps into cached prefix blocks.

## 2. Exact-Match Deterministic Response Caching

For batch extraction, tagging, or low-temperature (`temperature: 0`) tasks, hash every parameter that affects the output—including `model`, `promptVersion`, and `schemaVersion`—so prompt upgrades never serve stale cached completions:

```ts
import crypto from "node:crypto";

export function buildLlmCacheKey(params: {
  tenantId: string;
  model: string;
  promptVersion: string;
  input: string;
}): string {
  const payload = JSON.stringify([
    params.model,
    params.promptVersion,
    params.input.trim(),
  ]);
  const digest = crypto.createHash("sha256").update(payload).digest("hex");
  return `llm:${params.tenantId}:${digest}`;
}
```

## 3. Semantic Caching (and When to Be Careful)

A semantic cache embeds the user's question (`"How do I reset my API key?"`) and searches a vector cache for recent answered queries with very high cosine similarity (e.g., `>= 0.94`). If `"Where can I regenerate my API key?"` was answered 10 minutes ago, the cached answer returns in 30ms for $0.

### Critical Semantic Cache Safety Rules

1. **Set a strict similarity threshold (`0.93 – 0.97`)**: A loose `0.80` threshold will treat *"How do I upgrade my plan?"* and *"How do I cancel my plan?"* as identical and return a disastrously wrong answer!
2. **Never share semantic caches across private tenants**: Scope every cache lookup strictly by `tenantId` (and permission role), or restrict semantic caching exclusively to public, non-personalized documentation/FAQ traffic.
3. **Skip semantic caching for multi-turn dependent follow-ups**: Questions like *"Explain that second option in more detail"* depend on prior conversation history and cannot be matched in isolation.
4. **Invalidate on knowledge base updates**: Include a `docsVersion` filter or short TTL (e.g., 6–24 hours) so updated policies or pricing pages propagate cleanly.

## Practical Rollout Order

Start with **provider prompt caching** first—it takes 10 minutes to reorder your prompt prefix, carries zero false-positive risk, and immediately cuts both TTFT and token spend. Add **exact-match Redis caching** next for structured pipelines, and introduce **semantic caching** selectively for high-volume public FAQ routes backed by real accuracy evals.
