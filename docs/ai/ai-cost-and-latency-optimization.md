---
title: 'Optimizing AI Cost and Latency in Production'
date: '2026-12-06'
parent: null
order: 14
author: 'Rafiul Refat'
category: 'AI'
section: 'AI'
tags: ["ai", "performance", "cost optimization", "caching", "production"]
---

## Introduction

A prototype that costs $0.03 per request feels free while five teammates test it. Once 50,000 users hit that same endpoint ten times a day, those pennies turn into **$15,000 per day**—and slow 8-second waits quietly drive users away.

The good news: most production AI applications can cut costs by **50% to 85%** and feel dramatically faster with straightforward engineering techniques—without sacrificing answer quality.

## Where Cost and Latency Actually Come From

Before optimizing, measure three numbers per endpoint:

- **Input tokens vs. Output tokens**: Output tokens typically cost **3x to 5x more** than input tokens and dominate total generation time because tokens are generated sequentially.
- **TTFT (Time to First Token)**: Driven by prompt length and model size.
- **Retry & Agent Multiplier**: A 5-step agent loop replays the growing conversation history on every step, multiplying total input tokens quickly.

## Six High-Leverage Optimization Strategies

### 1. Tiered Model Routing (Right-Size Every Task)

Not every request needs a flagship reasoning model. Route simple tasks (intent classification, tag extraction, query rewriting, short summaries) to fast, inexpensive mini/flash models, and reserve large models only for complex multi-step reasoning.

```javascript
const MODEL_TIERS = {
  fast: "gemini-2.5-flash-lite",
  balanced: "gemini-2.5-flash",
  reasoning: "gemini-2.5-pro",
};

export function selectModel({ taskType, inputLength }) {
  if (taskType === "classify" || taskType === "extract" || taskType === "tag") {
    return MODEL_TIERS.fast;
  }
  if (taskType === "architecture_review" || inputLength > 25_000) {
    return MODEL_TIERS.reasoning;
  }
  return MODEL_TIERS.balanced;
}
```

### 2. Three Layers of Caching

| Cache Type | How It Works | Typical Savings |
| --- | --- | --- |
| **Prompt Prefix Caching** | Provider caches the static start of your prompt (system prompt + shared docs) | 50–90% off cached input tokens + faster TTFT |
| **Exact Response Cache** | Hash `(model, promptVersion, normalizedInput)` in Redis | 100% savings + `<10ms` latency on repeats |
| **Semantic Cache** | Embed incoming query and reuse a recent answer if cosine similarity exceeds a high threshold (`>= 0.95`) | High impact on FAQ & docs search |

> To maximize **Prompt Prefix Caching**, always keep static instructions and shared reference context at the *very beginning* of the prompt, and place dynamic per-user timestamps or inputs at the *end*.

### 3. Trim Verbose Outputs

Since output tokens are the slowest and priciest part of generation:

- Set explicit `maxOutputTokens` ceilings per endpoint.
- Ask for concise formats (short keys, bullet points, or compact JSON) when outputs are consumed by code rather than humans.
- Avoid asking for long step-by-step prose explanations on simple classification endpoints.

### 4. Run Independent Calls in Parallel

If a page needs three independent AI tasks (e.g., generating a summary, extracting tags, and checking sentiment), execute them concurrently with `Promise.all()` rather than sequentially—cutting wall-clock latency by up to 3x.

### 5. Use Batch APIs for Non-Interactive Workloads

For nightly document indexing, bulk translations, evaluation runs, or dataset labeling where users are not waiting live, submit jobs through asynchronous **Batch APIs**—most providers offer a **50% discount** in exchange for a 24-hour completion window.

### 6. Stream Everything User-Facing

Streaming tokens as they arrive does not reduce total compute time, but it reduces **perceived wait time** from 6+ seconds to under 0.5 seconds, making the entire interface feel responsive and alive.

## A Simple Cost-Control Checklist

1. Track `cost_per_request`, `p95_ttft_ms`, and `tokens_per_feature` in your observability dashboard.
2. Enforce per-user rate limits and daily token budgets to prevent runaway loops or abuse.
3. Run your eval suite whenever switching to a cheaper model tier to verify quality stays above your target threshold.

## Conclusion

Fast, affordable AI is achieved through smart system design—not compromises. Combining model routing, prefix and response caching, concise outputs, parallelization, and batch processing lets your AI features scale smoothly as traffic grows.
