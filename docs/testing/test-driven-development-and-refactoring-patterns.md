---
title: 'Pragmatic Test-Driven Development (TDD) and Safe Refactoring'
date: '2026-12-17'
parent: null
order: 6
author: 'Rafiul Refat'
category: 'testing'
section: 'Testing & QA'
tags: ['testing', 'tdd', 'refactoring', 'clean-code', 'qa', 'software-engineering']
---

Apply pragmatic Test-Driven Development (TDD) with the Red–Green–Refactor loop, characterization tests for legacy code, and clear rules on when TDD shines vs. when to prototype first.

## What Pragmatic TDD Actually Is

Test-Driven Development is often misunderstood as *"write every single test upfront before writing any code."* In reality, TDD is a tight **2-minute feedback loop**—**Red → Green → Refactor**—that turns vague requirements into crisp interfaces and regression-proof code:

1. **Red**: Write one small, failing test describing a concrete behavior or bug reproduction. Verify it actually fails for the expected reason.
2. **Green**: Write the simplest production code that makes the test pass—resist gold-plating or premature abstractions.
3. **Refactor**: Clean up duplication, naming, and modularity while every test stays green.

## Walking Through Red → Green → Refactor

Suppose you are implementing a rate-limit retry parser for HTTP `Retry-After` headers (which can be either delta seconds like `"30"` or an HTTP date string):

```ts
import assert from "node:assert/strict";
import test from "node:test";

export function parseRetryAfterMs(header: string | null, nowMs = Date.now()): number | null {
  if (!header) return null;
  const trimmed = header.trim();

  if (/^\d+$/.test(trimmed)) {
    return Number(trimmed) * 1000;
  }

  const targetMs = Date.parse(trimmed);
  if (Number.isNaN(targetMs)) return null;
  return Math.max(0, targetMs - nowMs);
}

test("parses numeric seconds and HTTP-date Retry-After headers", () => {
  const now = Date.parse("2026-12-17T12:00:00Z");
  assert.equal(parseRetryAfterMs("45", now), 45_000);
  assert.equal(parseRetryAfterMs("Thu, 17 Dec 2026 12:01:00 GMT", now), 60_000);
  assert.equal(parseRetryAfterMs("invalid-header", now), null);
});
```

Notice how writing the test first forced a crucial design improvement immediately: injecting `nowMs` as an optional parameter makes time-based edge cases 100% deterministic without mocking global `Date`.

## When TDD Shines vs. When to Prototype First

Pragmatic engineers match their workflow to the level of uncertainty:

| Scenario | Best Approach | Why |
| --- | --- | --- |
| **Bug fixes** | **Strict TDD (Always)** | Writing a failing regression test first proves you reproduced the exact bug and ensures it never returns |
| **Parsers, pricing, permissions, state machines** | **TDD** | Edge cases are clear and subtle; fast unit feedback prevents silent logic bugs |
| **Exploratory UI layouts & visual spikes** | **Prototype first, then test** | Requirements shift rapidly while iterating visually; lock in tests once the UX settles |
| **Legacy untested modules** | **Characterization tests first** | Capture existing behavior before changing a single line, then refactor safely |

## Safe Refactoring with Characterization Tests

When you inherit a scary 400-line billing function with zero tests, **never refactor it blind**:

1. **Wrap the entry point in characterization tests** covering typical inputs, boundary values, and weird edge cases observed in production logs.
2. **Make tiny, behavior-preserving commits**: Extract one pure helper function, run tests, commit. Rename confusing variables, run tests, commit.
3. **Never mix refactoring and feature changes in the same diff**: Reviewers can verify a pure refactor quickly, and if a bug surfaces later, `git bisect` pinpoints the exact cause immediately.

## Three Signs Your TDD Tests Are Healthy

- **You can refactor internal data structures without rewriting tests** because tests assert public inputs and outputs, not private helper calls.
- **The entire unit test suite runs in under 2 seconds**, so running it after every small edit feels effortless.
- **Every test name reads like living documentation** of a real domain invariant (`"rejects expired invite tokens"` instead of `"testValidate2"`).
