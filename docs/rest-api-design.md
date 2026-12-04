---
title: 'REST API Design Best Practices'
date: '2026-12-04'
parent: null
order: 7
author: 'Rafiul Refat'
category: 'backend'
section: 'Backend'
tags: ["backend", "rest api", "http", "system design"]
---

## Introduction

A well-designed **REST (Representational State Transfer) API** is predictable, self-descriptive, resilient to change, and easy for frontend, mobile, and third-party consumers to integrate. Poorly designed endpoints create tight coupling, inconsistent error handling, and brittle client code.

This guide covers the core architectural conventions used in production backend services—from resource modeling and HTTP semantics to pagination, error contracts, versioning, and security.

## Resource-Oriented URL Design

In REST, URLs identify **resources (nouns)** rather than actions (verbs). HTTP methods already express the action you want to perform.

- Use **plural nouns** for collections (`/users`, `/orders`, `/articles`).
- Use **kebab-case** for multi-word path segments (`/order-items`, `/billing-profiles`).
- Express clear **hierarchy** for nested sub-resources (`/users/42/orders`), keeping nesting to at most two levels deep.
- Avoid trailing slashes and file extensions (`.json`).

```http
# Good — resource-oriented
GET    /api/v1/articles
POST   /api/v1/articles
GET    /api/v1/articles/105
PATCH  /api/v1/articles/105
DELETE /api/v1/articles/105

# Avoid — RPC-style verbs in paths
GET    /api/v1/getAllArticles
POST   /api/v1/createNewArticle
POST   /api/v1/deleteArticleById/105
```

## HTTP Methods, Safety, and Idempotency

Choosing the right HTTP verb communicates caching behavior, retry safety, and mutation semantics to browsers, proxies, and API gateways.

| Method | Purpose | Safe | Idempotent | Typical Status |
| --- | --- | --- | --- | --- |
| `GET` | Retrieve a resource or collection | Yes | Yes | `200 OK` |
| `POST` | Create a new resource or trigger a process | No | No | `201 Created` |
| `PUT` | Replace an entire resource | No | Yes | `200 OK` / `204 No Content` |
| `PATCH` | Partially update specific fields | No | Depends | `200 OK` |
| `DELETE` | Remove a resource | No | Yes | `204 No Content` |

### Idempotency Keys for Non-Idempotent Writes

Network timeouts can cause clients to retry `POST` requests (such as creating a payment or order). Accept an `Idempotency-Key` header on critical write endpoints so retries return the original outcome rather than creating duplicates.

```javascript
export async function createOrderHandler(req, res) {
  const idempotencyKey = req.headers["idempotency-key"];
  if (!idempotencyKey) {
    return res.status(400).json({
      type: "https://api.example.com/errors/missing-idempotency-key",
      title: "Missing Idempotency Key",
      status: 400,
      detail: "The Idempotency-Key header is required for order creation.",
    });
  }

  const cachedResponse = await idempotencyStore.get(idempotencyKey);
  if (cachedResponse) {
    return res.status(cachedResponse.status).json(cachedResponse.body);
  }

  const order = await orderService.create(req.body);
  await idempotencyStore.set(idempotencyKey, { status: 201, body: order }, { ttlSeconds: 86400 });

  return res.status(201).location(`/api/v1/orders/${order.id}`).json(order);
}
```

## Meaningful HTTP Status Codes

Never return `200 OK` with `{ "success": false, "error": "..." }` inside the JSON body. Use accurate HTTP status codes so clients, monitoring tools, and CDNs behave predictably.

| Code | Meaning | When to Use |
| --- | --- | --- |
| `200 OK` | Request succeeded | Successful `GET`, `PUT`, or `PATCH` with response body |
| `201 Created` | Resource created | Successful `POST` (include `Location` header) |
| `204 No Content` | Succeeded with empty body | Successful `DELETE` or fire-and-forget update |
| `400 Bad Request` | Malformed request syntax | Invalid JSON or unreadable parameters |
| `401 Unauthorized` | Authentication required | Missing, expired, or invalid credentials/token |
| `403 Forbidden` | Authenticated but not permitted | User lacks role/permission for this resource |
| `404 Not Found` | Resource does not exist | Unknown ID or hidden private resource |
| `409 Conflict` | State conflict | Duplicate unique email or optimistic lock mismatch |
| `422 Unprocessable Content` | Validation failed | Well-formed JSON that fails domain validation rules |
| `429 Too Many Requests` | Rate limit exceeded | Include `Retry-After` header |
| `500 Internal Server Error` | Unexpected server fault | Never leak raw stack traces in production |

## Filtering, Sorting, and Pagination

Collection endpoints should never return unbounded tables. Always enforce a default and maximum page size.

### Offset vs. Cursor Pagination

- **Offset pagination** (`?page=2&limit=20`): Simple to implement and supports jumping to arbitrary page numbers, but degrades in SQL performance on deep offsets and suffers from duplicate/skipped items when rows are inserted concurrently.
- **Cursor pagination** (`?cursor=eyJpZCI6MTAwfQ&limit=20`): Scales in constant `O(1)` time with indexed columns and remains stable under concurrent writes—ideal for feeds, logs, and large datasets.

```http
GET /api/v1/articles?category=backend&sort=-publishedAt&limit=20&cursor=eyJpZCI6MTAwfQ
```

```json
{
  "data": [
    {
      "id": "art_101",
      "title": "Node.js Architecture and the Event Loop",
      "category": "backend",
      "publishedAt": "2026-12-05T00:00:00Z"
    }
  ],
  "pagination": {
    "limit": 20,
    "hasNextPage": true,
    "nextCursor": "eyJpZCI6MTIwfQ"
  }
}
```

## Standardized Error Responses (RFC 9457)

Adopt the **Problem Details for HTTP APIs (RFC 9457)** format so every endpoint reports errors with a consistent, machine-readable schema.

```json
{
  "type": "https://api.example.com/errors/validation-error",
  "title": "Validation Failed",
  "status": 422,
  "detail": "One or more request fields failed validation.",
  "instance": "/api/v1/users",
  "errors": [
    { "field": "email", "message": "Must be a valid email address" },
    { "field": "password", "message": "Must be at least 12 characters" }
  ]
}
```

## Versioning and Backward Compatibility

APIs evolve over time. Prefer additive, non-breaking changes (adding optional fields or new endpoints) before introducing a new major version.

- **URI Path Versioning** (`/api/v1/orders`, `/api/v2/orders`): Most explicit, easy to route, cache, and inspect in logs.
- **Deprecation Headers**: When retiring an endpoint, advertise it ahead of time with `Deprecation: true` and `Sunset` HTTP headers.

## Security and Rate Limiting Essentials

1. **Validate every input at the boundary**: Use schema validators (such as Zod or Joi) on `params`, `query`, and `body` before data touches your service layer.
2. **Enforce HTTPS and strict CORS**: Never allow wildcard `*` origins alongside credentials.
3. **Protect against abuse with rate limiting**: Return standard `RateLimit-Limit`, `RateLimit-Remaining`, and `Retry-After` headers.
4. **Authorize every resource access**: Check ownership/permissions on every object lookup to prevent BOLA (Broken Object Level Authorization).

## Conclusion

Great REST APIs prioritize clarity and consistency over cleverness. By modeling clean resource paths, honoring HTTP method and status semantics, paginating collections with cursors, standardizing errors with RFC 9457, and enforcing boundary validation, you build backend contracts that scale smoothly across teams and clients.
