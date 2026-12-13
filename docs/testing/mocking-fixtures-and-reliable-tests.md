---
title: 'Mocking, Test Doubles, and Eliminating Flaky Tests'
date: '2026-12-14'
parent: null
order: 2
author: 'Rafiul Refat'
category: 'testing'
section: 'Testing & QA'
tags: ['testing', 'mocking', 'flaky-tests', 'qa', 'best-practices']
---

Nothing erodes a team's trust in automated testing faster than **flaky tests**—tests that pass locally, fail randomly in CI, and pass again when re-run. Likewise, over-mocking can produce green test suites that hide broken production integrations. Knowing when to mock and how to keep tests deterministic keeps your suite fast and trustworthy.

## Understanding Test Doubles

Developers often call every replacement object a "mock," but choosing the right kind of test double keeps tests clearer and less brittle:

| Double | Purpose | Example |
| --- | --- | --- |
| **Fake** | Lightweight working implementation for tests | In-memory key-value store or local SQLite database |
| **Stub** | Returns canned answers to specific calls | Stubbing a clock to always return `2026-12-14T00:00:00Z` |
| **Spy** | Wraps a real function and records how it was called | Verifying an analytics logger received an error event |
| **Mock** | Pre-programmed with strict call expectations | Asserting an outbound email gateway was called once |

## When to Mock vs. When to Use the Real Thing

### Good Candidates for Mocking / Faking

- **Third-party external APIs** (Stripe, OpenAI, Twilio, SendGrid) that are slow, rate-limited, paid, or unavailable offline.
- **Non-deterministic inputs**: Current wall-clock time (`Date.now()`), random UUIDs, and environment variables.
- **Hard-to-trigger failure modes**: Network timeouts, `503 Service Unavailable`, disk-full errors, and rate-limit (`429`) responses.

### Avoid Mocking These

- **Code you own inside the same module**: Mocking internal helpers couples tests tightly to your current implementation and breaks refactoring.
- **Database query builders**: Mocking an ORM's fluent chain (`.select().where().orderBy()`) only proves you called methods in order—it never catches invalid SQL, missing indexes, or broken constraints.

## Dependency Injection Makes Code Testable

Instead of reaching into global singletons or monkey-patching module imports, pass external dependencies as parameters with sensible defaults:

```ts
export interface Clock {
  now(): Date;
}

export function isTrialExpired(
  trialEndsAt: Date,
  clock: Clock = { now: () => new Date() }
): boolean {
  return clock.now().getTime() > trialEndsAt.getTime();
}
```

Testing edge cases (1 millisecond before expiry vs. 1 millisecond after) becomes trivial, readable, and 100% deterministic without patching global `Date`.

## Top Causes of Flaky Tests (and How to Fix Them)

1. **Arbitrary `sleep()` / `setTimeout()` waits**:
   - *Fix*: Wait on explicit conditions or DOM state (`await expect(page.getByText('Saved')).toBeVisible()`) instead of fixed delays.
2. **Shared mutable state between tests**:
   - *Fix*: Give every test its own fresh fixture data, unique IDs, or wrapped database transaction that rolls back after each test.
3. **Time zone and date sensitivity**:
   - *Fix*: Run tests in `TZ=UTC` and inject fixed timestamps rather than depending on the developer's local midnight or daylight saving rules.
4. **Unordered collections compared strictly**:
   - *Fix*: Add deterministic `ORDER BY` clauses in SQL queries or sort arrays before deep equality assertions.
5. **Hidden network calls**:
   - *Fix*: Block unexpected external network requests in test setup (for example, via MSW or fetch guards) so tests fail loudly instead of silently depending on live internet access.

## Use Builder Factories for Test Fixtures

Avoid giant shared JSON fixture files that every test mutates or depends on. Write small factory helpers that populate valid defaults and let each test override only the fields relevant to its assertion:

```ts
export function buildUser(overrides: Partial<User> = {}): User {
  return {
    id: `usr_${Math.random().toString(36).slice(2, 10)}`,
    email: "dev@example.com",
    role: "member",
    active: true,
    ...overrides,
  };
}
```

When a test reads `buildUser({ role: "admin" })`, any reader immediately understands why that test exists without wading through 40 lines of boilerplate setup.
