---
title: 'GraphQL vs. REST: API Architecture, N+1 Solving, and Trade-Offs'
date: '2026-12-17'
parent: null
order: 14
author: 'Rafiul Refat'
category: 'backend'
section: 'Backend'
tags: ['backend', 'graphql', 'rest', 'api-design', 'dataloader', 'architecture']
---

Compare GraphQL vs. REST API architecture in production—covering over-fetching, HTTP caching, DataLoader N+1 batching, query depth limits, and when to choose each style.

## Core Architectural Difference

Both REST and GraphQL transmit JSON over HTTP, but they model data access differently:

- **REST** organizes an API around **resource URLs** (`/v1/orders/42`, `/v1/users/7/posts`) and standard HTTP verbs (`GET`, `POST`, `PUT`, `PATCH`, `DELETE`), where the **server** decides each endpoint's response shape.
- **GraphQL** exposes a **single typed schema endpoint** (`/graphql`), where the **client** specifies the exact nested fields it needs in a single query.

## GraphQL vs. REST Side-by-Side Comparison

| Dimension | REST | GraphQL |
| --- | --- | --- |
| **Data Fetching** | Fixed payloads; complex screens may need multiple round trips | Clients request exact fields across relations in one round trip |
| **HTTP & CDN Caching** | Native (`Cache-Control`, `ETag`, `304`, CDN edge caching on `GET`) | Harder because most queries use `POST` (requires persisted queries or normalized client caches) |
| **Type Safety & Schema** | Optional via OpenAPI / Swagger + codegen | Built-in strongly typed SDL schema and introspection |
| **Error Handling** | Standard HTTP status codes (`400`, `401`, `404`, `409`, `429`) | Often returns `200 OK` with an `errors` array alongside partial `data` |
| **File Uploads & Webhooks** | Straightforward multipart uploads and simple webhook endpoints | Awkward; usually offloaded to signed REST upload URLs |
| **Rate Limiting** | Simple requests-per-minute per endpoint | Must rate-limit by **query complexity/cost**, not just request count |

## Solving the GraphQL N+1 Query Problem with DataLoader

GraphQL's biggest performance trap is nested resolvers. If a query fetches 50 articles and each article resolves its `author` independently, your server fires `1 + 50 = 51` SQL queries for a single HTTP request.

**DataLoader** solves this cleanly by batching all `load(authorId)` calls made within the same event-loop tick into **one** batched SQL query:

```ts
import DataLoader from "dataloader";

export function createAuthorLoader(db: Database) {
  return new DataLoader<string, Author | null>(async (authorIds) => {
    const rows = await db.query<Author>(
      "SELECT id, name, avatar_url FROM authors WHERE id = ANY($1)",
      [authorIds]
    );

    const byId = new Map(rows.map((row) => [row.id, row]));
    // DataLoader requires results in the exact order of requested keys
    return authorIds.map((id) => byId.get(id) ?? null);
  });
}
```

Always create a **fresh DataLoader instance per HTTP request** (never share one globally across users), so per-request caching never leaks private records across sessions.

## Hardening a Production GraphQL API

Because clients construct arbitrary nested queries, an unprotected GraphQL server is vulnerable to denial-of-service via deeply nested circular queries (`user { friends { friends { friends { ... } } } }`). Always enforce four guardrails:

1. **Maximum query depth** (e.g., reject queries nested deeper than `6` levels).
2. **Query cost / complexity limits** assigning higher weights to paginated lists (`limit: 100`).
3. **Persisted queries (Allowlisting)** in production so public clients send a pre-approved query hash instead of arbitrary ad-hoc queries—this also enables `GET` requests and full CDN edge caching.
4. **Disable introspection in public production APIs** unless your API is intentionally open for external developer discovery.

## When to Choose REST vs. GraphQL

### Choose REST When

- You are building a **public developer API**, webhook system, or CRUD backend where simple `curl` usability and HTTP status semantics matter.
- Heavy **CDN edge caching** (`GET` + `Cache-Control` / `stale-while-revalidate`) is central to performance and cost.
- You have a small team and want minimal schema/resolver boilerplate.

### Choose GraphQL When

- Multiple distinct clients (**Web, iOS, Android, partner dashboards**) consume the same deeply connected domain graph with very different field requirements.
- Frontend teams iterate rapidly on UI screens without waiting for custom backend endpoint changes on every sprint.
- You want a federated schema unifying several internal microservices behind a strongly typed API graph.

## Pragmatic Hybrid Pattern

Many high-performing teams use **both**: REST for authentication, webhooks, file uploads, and edge-cached public endpoints—and GraphQL (or a BFF) for complex, authenticated product dashboards with rich relational data.
