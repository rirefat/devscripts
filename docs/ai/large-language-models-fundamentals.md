---
title: 'Large Language Models (LLMs) Fundamentals'
date: '2026-12-05'
parent: null
order: 1
author: 'Rafiul Refat'
category: 'AI'
section: 'AI'
tags: ["ai", "llm", "transformers", "machine learning"]
---

## Introduction

**Large Language Models (LLMs)** are neural networks built on the **Transformer architecture** and trained on vast corpora of text and code to predict the next token in a sequence. Despite that simple training objective, scaling parameters, data, and post-training alignment enables LLMs to reason, write code, summarize documents, and invoke external tools.

Understanding how tokenization, context windows, attention, and sampling parameters work under the hood helps software engineers design faster, cheaper, and more reliable AI features.

## Core Architecture Concepts

### 1. Tokenization

LLMs do not read raw characters or whole words—they split input text into **tokens** (subword units such as Byte-Pair Encoding). For English prose, 1 token is roughly 4 characters or ~0.75 words, while code or non-Latin scripts often require more tokens per word.

- Billing, rate limits, and context limits are all measured in **tokens** (input tokens + output tokens).
- Inefficient prompts (repeated JSON keys, unminified HTML, giant logs) directly inflate latency and cost.

### 2. Self-Attention and Context Windows

The **context window** is the maximum number of tokens (system instructions + conversation history + retrieved documents + generated output) a model can attend to in a single request.

Self-attention lets each token weigh its relevance against every other token in the context window. While modern models support 128K to 1M+ token windows, stuffing irrelevant text degrades both latency and recall (often called the **"lost in the middle"** effect).

### 3. Pre-Training vs. Post-Training

| Stage | Objective | Result |
| --- | --- | --- |
| **Pre-Training** | Next-token prediction over trillions of tokens | Base model with broad world & code knowledge |
| **Supervised Fine-Tuning (SFT)** | Learn instruction-following from curated examples | Conversational assistant behavior |
| **Preference Alignment (RLHF / DPO)** | Optimize for helpfulness, safety, and accuracy | Reliable, steerable production model |

## Decoding and Sampling Parameters

When generating each token, the model outputs a probability distribution (logits) over its vocabulary. Sampling parameters control how the next token is picked:

| Parameter | Low Value Behavior | High Value Behavior | Recommended Use |
| --- | --- | --- | --- |
| **`temperature`** (`0.0–2.0`) | Deterministic, picks highest-probability tokens | Creative, higher variance | `0.0–0.2` for code/extraction; `0.7–1.0` for brainstorming |
| **`top_p`** (`0.0–1.0`) | Considers only the smallest set of top tokens summing to `p` | Broad vocabulary sampling | Tune either `temperature` OR `top_p`, rarely both |
| **`max_tokens`** | Hard cap on output length | Longer completions | Always set explicitly to protect latency and budgets |

```javascript
const requestPayload = {
  model: "gemini-2.5-flash",
  temperature: 0.2,
  maxOutputTokens: 1024,
  contents: [
    {
      role: "user",
      parts: [{ text: "Explain the difference between TCP and UDP in 3 bullets." }],
    },
  ],
};
```

## Latency Metrics That Matter in Production

When benchmarking LLMs for user-facing web apps, track two separate latency numbers:

- **TTFT (Time to First Token)**: How long the user waits before the first token arrives. Dominated by input prompt size and prefill compute.
- **TPS (Tokens Per Second)**: How fast output streams once generation starts. Dominated by model size and memory bandwidth.

### Practical Optimization Tips

1. **Right-size the model**: Use fast, lightweight models for classification, routing, and extraction; reserve larger reasoning models for complex synthesis.
2. **Leverage prompt caching**: Keep static system instructions and shared reference context at the very beginning of the prompt so provider prefix caches hit consistently.
3. **Stream outputs**: Streaming improves perceived latency dramatically even when total generation time stays identical.

## Conclusion

Treating LLMs as probabilistic token-processing engines—rather than magical black boxes—unlocks predictable engineering. Managing token budgets, setting appropriate sampling parameters, and measuring TTFT/TPS will immediately make your AI-powered features faster and more cost-effective.
