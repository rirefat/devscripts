---
title: 'Structured Outputs and Schema Validation'
date: '2026-12-05'
parent: null
order: 6
author: 'Rafiul Refat'
category: 'AI'
section: 'AI'
tags: ["ai", "structured outputs", "zod", "json schema", "typescript"]
---

## Introduction

Unstructured prose is easy for humans to read, but brittle for downstream software systems. When your application uses an LLM to extract invoice fields, classify tickets, generate UI props, or populate a database, you need **guaranteed structured JSON** that conforms strictly to your application types.

Modern LLM APIs support **Constrained Decoding (Structured Outputs)**, which masks invalid tokens at generation time so the output is syntactically and structurally bound to a JSON Schema.

## Prompt-Only JSON vs. Constrained Decoding

| Approach | Syntax Guarantee | Schema Compliance | Failure Risk |
| --- | --- | --- | --- |
| Prompt asking for JSON | None (often wrapped in prose/markdown) | Low | Frequent `JSON.parse` errors |
| Generic JSON Mode | Valid JSON syntax | Partial (missing keys, wrong types) | Runtime shape mismatches |
| **Structured Outputs (JSON Schema)** | Valid JSON syntax | Guaranteed against schema | Only semantic edge cases remain |

## End-to-End Type-Safe Extraction with Zod

Even with constrained decoding enabled, always validate responses at your application boundary with a runtime validator such as **Zod** to enforce domain invariants (URLs, date ranges, non-empty strings, cross-field rules).

```typescript
import { z } from "zod";

export const ReleaseNotesSchema = z.object({
  version: z.string().regex(/^\d+\.\d+\.\d+$/, "Must follow semver"),
  summary: z.string().min(10).max(240),
  breakingChanges: z.array(z.string()),
  highlights: z
    .array(
      z.object({
        category: z.enum(["feature", "fix", "performance", "security"]),
        title: z.string().min(3),
        impact: z.string().min(5),
      })
    )
    .min(1),
});

export type ReleaseNotes = z.infer<typeof ReleaseNotesSchema>;
```

## Self-Healing Validation Retry Pattern

When semantic or domain validation fails (for example, a date falls outside a valid business window), feed the structured Zod error back to the model for one targeted repair pass instead of failing immediately:

```typescript
export async function generateValidated<T>({
  prompt,
  schema,
  callModel,
  maxRetries = 2,
}: {
  prompt: string;
  schema: z.ZodType<T>;
  callModel: (input: string) => Promise<string>;
  maxRetries?: number;
}): Promise<T> {
  let currentPrompt = prompt;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    const raw = await callModel(currentPrompt);

    try {
      const parsedJson = JSON.parse(raw);
      const checked = schema.safeParse(parsedJson);
      if (checked.success) {
        return checked.data;
      }

      const issues = checked.error.issues
        .map((i) => `${i.path.join(".")}: ${i.message}`)
        .join("; ");

      currentPrompt = `${prompt}\n\nYour previous JSON failed validation: ${issues}. Return corrected JSON only.`;
    } catch {
      currentPrompt = `${prompt}\n\nYour previous response was not valid JSON. Return valid JSON only.`;
    }
  }

  throw new Error("Failed to obtain schema-valid structured output.");
}
```

## Schema Design Best Practices

- **Keep schemas shallow**: Avoid deeply nested recursive objects—flat, explicit shapes yield dramatically higher accuracy.
- **Make uncertain fields nullable**: Allow `string | null` for optional extracted fields so the model emits `null` instead of hallucinating a fake value.
- **Put reasoning fields first**: Including a short `rationale: string` field before enum decisions lets the model think before committing to a label.
- **Use enums over free-text strings**: Whenever a field has a finite set of valid values, declare them explicitly.

## Conclusion

Combining provider-level JSON Schema Structured Outputs with runtime Zod validation and bounded retry loops turns probabilistic language models into strongly typed, contract-safe data pipelines.
