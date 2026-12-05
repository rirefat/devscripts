---
title: 'Evaluating LLM Applications (AI Evals)'
date: '2026-12-05'
parent: null
order: 8
author: 'Rafiul Refat'
category: 'AI'
section: 'AI'
tags: ["ai", "evals", "testing", "llm", "quality assurance"]
---

## Introduction

In traditional software, unit tests assert exact deterministic outputs. In AI applications, outputs are probabilistic—changing a single sentence in a system prompt or upgrading a model snapshot can silently fix one edge case while breaking twenty others.

**AI Evals (Evaluations)** replace guesswork and "vibe checks" with repeatable, automated scoring over curated test cases so you can ship prompt, retrieval, and model changes with confidence.

## Building a Golden Evaluation Dataset

Start small and grounded in real user behavior:

1. Collect **30–100 representative inputs** covering happy paths, ambiguous queries, edge cases, and adversarial inputs.
2. Pair each case with expected assertions—such as required facts, target labels, expected tool calls, or reference answers.
3. Turn every production bug report into a permanent regression test case in your eval suite.

## Three Layers of Graders

| Grader Type | Speed & Cost | Best Used For |
| --- | --- | --- |
| **Deterministic Code Assertions** | Instant, free | Valid JSON/Zod schemas, exact classification labels, tool call arguments, latency/token budgets, banned strings |
| **LLM-as-a-Judge** | Seconds, low cost | Faithfulness to retrieved context, tone, completeness, rubric-based grading |
| **Human Expert Review** | Slow, high cost | Calibrating LLM judges, high-stakes medical/legal/financial QA |

### Example: Combining Deterministic and Rubric Graders

```javascript
export async function runEvalSuite({ dataset, runPipeline, judgeFaithfulness }) {
  const results = [];

  for (const testCase of dataset) {
    const start = performance.now();
    const output = await runPipeline(testCase.input);
    const latencyMs = Math.round(performance.now() - start);

    const hasRequiredKeywords = testCase.mustInclude.every((kw) =>
      output.text.toLowerCase().includes(kw.toLowerCase())
    );
    const faithfulness = await judgeFaithfulness({
      context: output.retrievedContext,
      answer: output.text,
    });

    results.push({
      id: testCase.id,
      passed: hasRequiredKeywords && faithfulness.score >= 0.8,
      latencyMs,
      faithfulnessScore: faithfulness.score,
    });
  }

  const passRate = results.filter((r) => r.passed).length / results.length;
  return { passRate, results };
}
```

## Key Metrics for Production AI Systems

- **Task Accuracy / Pass Rate**: Percentage of golden cases meeting all acceptance criteria.
- **Faithfulness (Groundedness)**: Whether every claim in a RAG response is directly supported by retrieved context (measures hallucination rate).
- **Retrieval Recall@K**: Whether the relevant source document appeared in the top-K retrieved chunks.
- **Tool Call Accuracy**: Whether the agent picked the right tool with valid arguments.
- **Operational Metrics**: p50/p95 latency, input/output token usage, and cost per 1,000 requests.

## Calibrating LLM-as-a-Judge

LLM judges are fast and scalable, but require discipline to avoid bias:

- Prefer **binary (`PASS`/`FAIL`) or tight 3-point rubrics** with explicit scoring definitions over vague 1–10 scales.
- Mitigate **position bias** in A/B comparisons by randomly swapping response order.
- Periodically audit judge scores against human labels to verify alignment (target >85% agreement).

## Integrating Evals into CI/CD

Run fast deterministic evals on every Pull Request, and run full LLM-judge suites on prompt or model upgrades before deploying to production. Track pass rates, latency, and token cost across versions like performance benchmarks.

## Conclusion

Evals are the single highest-leverage engineering practice for AI teams. With a modest golden dataset, deterministic assertions, and calibrated rubric graders, you can iterate rapidly on prompts, RAG, and models without risking silent regressions.
