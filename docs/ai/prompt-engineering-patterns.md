---
title: 'Prompt Engineering Patterns for Developers'
date: '2026-12-05'
parent: null
order: 2
author: 'Rafiul Refat'
category: 'AI'
section: 'AI'
tags: ["ai", "prompt engineering", "llm", "best practices"]
---

## Introduction

**Prompt engineering** is the discipline of structuring instructions, context, and constraints so an LLM consistently produces accurate, parseable outputs. In production software, prompts are **source code**—they should be versioned, modular, parameterized, and verified with automated evaluations.

## Anatomy of a Production Prompt

A clean prompt separates stable behavioral rules from dynamic per-request inputs:

1. **Role & Objective**: Define what the system is responsible for and what success looks like.
2. **Rules & Constraints**: State explicit boundaries (format, tone, refusal criteria, length limits).
3. **Reference Context**: Wrap retrieved documents or user data inside unambiguous delimiters.
4. **Examples (Few-Shot)**: Show 2–4 representative input/output pairs, including edge cases.
5. **Task Input**: Supply the concrete request at the end of the prompt.

## High-Impact Prompting Patterns

### 1. Explicit Delimiters (XML / Markdown Tags)

Wrapping untrusted user input or retrieved context inside XML-style tags helps the model clearly distinguish instructions from data.

```xml
<instructions>
Summarize the bug report below into a single JSON object with keys:
"severity" ("low" | "medium" | "high"), "component", and "summary".
Only use facts stated inside the <bug_report> block.
</instructions>

<bug_report>
Users on Safari 18 cannot dismiss the search dialog when clicking the backdrop.
Pressing Escape still works.
</bug_report>
```

### 2. Few-Shot Prompting

Providing concrete input/output demonstrations beats paragraphs of abstract prose—especially for custom formatting, classification taxonomies, or domain-specific style.

```javascript
export function buildClassificationPrompt(ticketText) {
  return `Classify the support ticket into one category: billing, auth, bug, or feature.
Return only the category label.

Examples:
Ticket: "My invoice shows two charges for November."
Category: billing

Ticket: "SSO login redirects back to /login in a loop."
Category: auth

Ticket: "Can we export reports as CSV?"
Category: feature

Now classify:
Ticket: ${JSON.stringify(ticketText)}
Category:`;
}
```

### 3. Structured Reasoning Before Final Answers

For multi-step analysis (code review, root-cause debugging, policy checks), ask the model to evaluate criteria step by step before producing its final verdict. When using JSON outputs, place a `"reasoning"` field **before** the `"decision"` field so the model generates its rationale prior to committing to the conclusion.

### 4. Escape Hatches to Reduce Hallucinations

Always tell the model what to do when required information is missing:

- *"If the provided context does not contain enough information to answer, respond with `INSUFFICIENT_CONTEXT` and list what is missing."*

## Anti-Patterns to Avoid

| Anti-Pattern | Why It Fails | Better Alternative |
| --- | --- | --- |
| Negative-only rules ("Don't do X, never say Y") | Models attend heavily to forbidden tokens | State positive, affirmative instructions |
| Mixing instructions and raw user text | Invites prompt injection and confusion | Separate system prompt and delimited user blocks |
| Monolithic mega-prompts | Hard to debug and brittle across tasks | Decompose into focused single-purpose steps |
| Hardcoding prompts inline across files | No audit trail or rollback path | Store versioned prompt templates in dedicated modules |

## Managing Prompts Like Code

Treat prompts as first-class versioned artifacts:

- Keep prompt templates in `prompts/` with typed variable builders.
- Log prompt version IDs alongside model name and latency metrics.
- Run regression evals whenever modifying wording or upgrading model versions.

## Conclusion

Reliable prompt engineering relies on clarity, separation of data from instructions, representative few-shot examples, and explicit uncertainty handling. Combined with version control and automated evals, well-engineered prompts turn non-deterministic models into dependable software components.
