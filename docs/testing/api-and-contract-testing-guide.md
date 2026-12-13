---
title: 'API Testing and Contract Testing for Backend Services'
date: '2026-12-13'
parent: null
order: 4
author: 'Rafiul Refat'
category: 'testing'
section: 'Testing & QA'
tags: ['testing', 'api-testing', 'contract-testing', 'backend', 'openapi', 'qa']
---

Build rock-solid backend APIs with automated HTTP integration tests, schema validation assertions, and consumer-driven contract testing that catch breaking changes before deployment.

## Why API Tests Deliver the Highest ROI

HTTP API tests sit right in the sweet spot of the testing spectrum: they run **10x faster than browser E2E tests** while exercising real routing, middleware, authentication, validation schemas, serialization, and database queries together.

## What Every API Endpoint Should Be Tested For

Do not test only the `200 OK` happy path. Cover these five behavioral contracts on every critical endpoint:

| Check | What You Assert | Bug It Catches |
| --- | --- | --- |
| **Happy Path** | Expected `200`/`201` status, response shape, and persisted DB state | Broken serialization or silent persistence bugs |
| **Input Validation** | `400`/`422` with clear error details on invalid or missing fields | Unchecked crashes (`500`) on malformed client payloads |
| **Auth & Authorization** | `401` when unauthenticated; `403` when accessing another user's resource | Missing auth middleware or IDOR data leaks |
| **Not Found & Edge States** | `404` for unknown IDs; `409` for duplicate unique keys | Leaked database error strings or inconsistent status codes |
| **Idempotency & Pagination** | Repeated `PUT`/`DELETE` or `Idempotency-Key` behaves safely; cursor pagination skips zero rows | Duplicate charges or broken infinite scroll |

## Writing Clean HTTP Integration Tests

Validate both the HTTP status code and the exact JSON contract using a runtime schema validator like Zod so accidental field renames fail immediately:

```ts
import assert from "node:assert/strict";
import test from "node:test";
import { z } from "zod";

const projectResponseSchema = z.object({
  id: z.string().min(1),
  name: z.string(),
  status: z.enum(["active", "archived"]),
  createdAt: z.string().datetime(),
});

test("POST /api/projects creates a project and rejects unauthorized calls", async () => {
  const unauthRes = await fetch("http://127.0.0.1:4000/api/projects", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name: "Billing Service" }),
  });
  assert.equal(unauthRes.status, 401);

  const res = await fetch("http://127.0.0.1:4000/api/projects", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: "Bearer test-valid-token",
    },
    body: JSON.stringify({ name: "Billing Service" }),
  });
  assert.equal(res.status, 201);

  const parsed = projectResponseSchema.parse(await res.json());
  assert.equal(parsed.name, "Billing Service");
});
```

## Contract Testing: Stopping Cross-Team Breakages

When Service A (or a Mobile/Frontend app) depends on Service B, spinning up every microservice simultaneously in a shared staging environment is slow and constantly broken. **Contract testing** verifies compatibility between consumers and providers independently:

### Two Practical Contract Testing Approaches

1. **Schema-First (OpenAPI / GraphQL / Protobuf)**:
   - Publish a versioned OpenAPI spec as the single source of truth.
   - Run automated breaking-change diffing (`oasdiff`) in CI to flag removed fields, renamed properties, or narrowed enums before merge.
   - Generate TypeScript client types directly from the schema so frontend builds catch mismatches at compile time.
2. **Consumer-Driven Contracts (Pact)**:
   - Each consumer records the exact requests it sends and the minimal response fields it actually uses into a contract file.
   - The provider verifies every consumer contract in its own CI pipeline—knowing instantly whether changing a field breaks any real consumer.

## Keeping Backend API Tests Fast and Isolated

- Boot your HTTP app in-process (or on an ephemeral port `0`) per test suite rather than depending on a manually started dev server.
- Run tests against a dedicated ephemeral database (Docker Compose or Testcontainers) and clean tables between tests via wrapped transactions or `TRUNCATE ... RESTART IDENTITY CASCADE`.
- Assert **error payload consistency** (`{ error, message, requestId }`) so clients always receive structured errors rather than raw stack traces.
