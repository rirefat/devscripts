---
title: 'Idempotency Keys in REST APIs: Preventing Duplicate Charges and Writes'
date: '2026-12-30'
parent: null
order: 16
author: 'Rafiul Refat'
category: 'backend'
section: 'Backend'
tags: ['backend', 'rest', 'idempotency', 'api-design', 'payments', 'reliability']
---

Prevent double charges, duplicate orders, and flaky mobile retries in REST APIs by implementing Idempotency-Key headers, request fingerprinting, and atomic locking.

## Why Network Retries Cause Duplicate Mutations

Imagine a mobile user taps **"Pay $49"**. Your server charges their card, commits the order to PostgreSQL, and begins sending `201 Created`—but the user's phone enters a subway tunnel before the HTTP response arrives.

The client sees a network timeout and automatically retries `POST /v1/charges`. Because `POST` is **not naturally idempotent**, a naive backend charges the customer a second time.

## HTTP Method Idempotency Basics

| HTTP Method | Naturally Idempotent? | Meaning |
| --- | --- | --- |
| `GET`, `HEAD`, `OPTIONS` | Yes (and Safe) | Read-only; repeating causes no state changes |
| `PUT` | Yes | Replaces the target resource with the same representation |
| `DELETE` | Yes | Deleting an already-deleted resource leaves the same end state |
| `POST` | **No** | Creates a new resource or triggers a side effect on every call |

**Idempotency Keys** make non-idempotent `POST` (and `PATCH`) endpoints safely retryable.

## How the `Idempotency-Key` Protocol Works

1. **Client generates a unique key** (typically a UUIDv4 or UUIDv7) per logical user action—not per HTTP retry—and sends it in the `Idempotency-Key` header:

```http
POST /v1/payments HTTP/1.1
Content-Type: application/json
Idempotency-Key: 0194158b-7a1c-7e20-9a14-8c2f3b910e44

{
  "orderId": "ord_7421",
  "amountCents": 4900,
  "currency": "USD"
}
```

2. **Server scopes the key to the authenticated actor** (`(user_id, idempotency_key)`) and hashes the normalized request body (`request_hash`).
3. **First request**: Inserts an `in_progress` lock row in PostgreSQL (or Redis `SET NX`), processes the payment, saves the serialized status code + JSON body alongside the key, and returns the response.
4. **Retry with identical key + same payload**:
   - If the original request already completed → return the **exact stored HTTP status and response body** without re-running side effects.
   - If the original request is still `in_progress` → return `409 Conflict` (`Retry-After: 2`) so concurrent duplicate taps never race.
5. **Retry with identical key + different payload**: Return `422 Unprocessable Entity`—preventing accidental key reuse bugs.

## PostgreSQL Schema for Atomic Idempotency

```sql
CREATE TABLE idempotency_keys (
  user_id BIGINT NOT NULL,
  key TEXT NOT NULL,
  request_hash TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('in_progress', 'completed')),
  response_status INT,
  response_body JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  expires_at TIMESTAMPTZ NOT NULL DEFAULT NOW() + INTERVAL '24 hours',
  PRIMARY KEY (user_id, key)
);
```

### Handling Errors Properly

- **Validation errors (`400` / `422`) or `401` / `403`**: Do **not** permanently lock an idempotency key for rejected client errors (or clear the lock cleanly).
- **Transient `5xx` server errors**: Delete the `in_progress` row on crash/rollback so the client can safely retry with the same key once the outage clears.
- **Expiration & cleanup**: Retain completed idempotency records for **24–72 hours** and prune expired rows via a scheduled background job so the table stays lean.

## Practical Checklist

- Always scope keys by **tenant or user ID** so one user cannot collide with or probe another user's key.
- Generate the key on the **client when the checkout session/form initializes** (resetting it only after a new distinct action starts).
- Propagate your own deterministic idempotency key (`order:${orderId}:charge`) when calling downstream payment providers like Stripe.
