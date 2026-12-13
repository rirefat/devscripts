---
title: 'Modern Testing Strategy: Unit, Integration, and E2E'
date: '2026-12-14'
parent: null
order: 1
author: 'Rafiul Refat'
category: 'testing'
section: 'Testing & QA'
tags: ['testing', 'unit-testing', 'integration-testing', 'e2e', 'qa']
---

Automated tests exist for one reason: giving your team the confidence to refactor and ship quickly without breaking users. A great testing strategy balances execution speed, maintenance cost, and real-world confidence by combining unit, integration, and end-to-end (E2E) tests in the right proportions.

## Comparing the Three Core Test Layers

| Layer | Scope | Speed | Confidence | Ideal Ratio |
| --- | --- | --- | --- | --- |
| **Unit Tests** | Pure functions, parsers, validators, business rules | `< 5 ms` each | High for edge cases & algorithms | Many |
| **Integration Tests** | Multiple modules working together (API routes + DB, React component + state) | `50 – 500 ms` | Very high for real component & API contracts | Most valuable core |
| **End-to-End (E2E)** | Full browser + real server + critical user journeys | `2 – 15 s` each | Highest real-world realism | Focused set of critical flows |

## What to Test at Each Layer

### 1. Unit Tests for Pure Logic and Edge Cases

Write fast unit tests whenever logic has branching rules, formatting, scoring, or schema validation:

```ts
import assert from "node:assert/strict";
import test from "node:test";

function calculateDiscountedTotal(subtotalCents: number, percentOff: number): number {
  const clamped = Math.min(100, Math.max(0, percentOff));
  return Math.round(subtotalCents * (1 - clamped / 100));
}

test("clamps out-of-range discounts and rounds cleanly", () => {
  assert.equal(calculateDiscountedTotal(1999, 15), 1699);
  assert.equal(calculateDiscountedTotal(1999, 150), 0);
  assert.equal(calculateDiscountedTotal(1999, -10), 1999);
});
```

### 2. Integration Tests for Real Contracts

Integration tests give the highest return on investment in web apps because most bugs happen at **boundaries**—SQL queries, serialization, authentication middleware, form validation, and component interactions.

- Test API handlers against a real ephemeral test database (e.g., PostgreSQL in Docker or Testcontainers) rather than mocking every SQL call.
- Test UI components by querying **accessible roles and labels** (`getByRole('button', { name: 'Submit' })`) instead of internal CSS classes or component state.

### 3. End-to-End Tests for Revenue-Critical Journeys

Keep your Playwright or Cypress E2E suite lean and focused on journeys where failure hurts immediately:

- Sign up, login, and password reset
- Core search, navigation, or creation workflow
- Checkout, billing, or primary form submission

## Test Behavior, Not Implementation Details

A brittle test breaks every time you rename a private helper or refactor internal state, even when the user-facing behavior did not change:

- **Avoid**: Asserting that `internalHelper()` was called twice with specific private arguments.
- **Prefer**: Asserting observable outputs—HTTP status codes, database rows, rendered accessible text, and emitted events.

## Running Tests Automatically in CI

Tests only protect your main branch when they run automatically on every pull request:

1. Run **static checks** (`typecheck`, `lint`, content validation) and **unit tests** first so obvious failures return feedback in under 30 seconds.
2. Run **integration tests** and **production builds** in parallel jobs.
3. Run **E2E smoke tests** against the built production app before merging or promoting to production.
