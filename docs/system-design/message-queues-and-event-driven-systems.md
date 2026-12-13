---
title: 'Message Queues, Rate Limiting, and Event-Driven Systems'
date: '2026-12-14'
parent: null
order: 2
author: 'Rafiul Refat'
category: 'system design'
section: 'System Design'
tags: ['system-design', 'message-queues', 'rate-limiting', 'event-driven', 'backend']
---

When every user request waits synchronously for slow downstream tasks—like sending emails, generating thumbnails, syncing CRMs, or calling AI APIs—your API latency spikes and transient outages cascade across the entire system. **Message queues** and **rate limiting** decouple work, absorb traffic bursts, and protect critical infrastructure.

## Synchronous vs. Asynchronous Processing

- **Synchronous (Request–Response)**: Best when the user needs the exact result immediately (login, reading a page, checking cart total).
- **Asynchronous (Queue-Backed)**: Best for slow, retryable, or fan-out work (sending receipts, video transcoding, webhook delivery, indexing search documents).

The API validates the request, writes the intent to the database, enqueues a lightweight job message, and immediately returns `202 Accepted`.

## Message Queues vs. Event Streams

| Capability | Work Queue (SQS, BullMQ, RabbitMQ) | Event Log / Stream (Kafka, NATS JetStream) |
| --- | --- | --- |
| **Delivery Model** | Competing consumers—each job processed once | Multiple independent consumer groups read the same log |
| **Retention** | Deleted once acknowledged | Retained for hours, days, or indefinitely for replay |
| **Ordering** | Best-effort (or FIFO per group) | Strict ordering within each partition |
| **Typical Use** | Background jobs, emails, PDF exports | Audit logs, analytics pipelines, CDC, multi-service events |

## Designing Idempotent Consumers

Distributed queues almost always provide **at-least-once delivery**, meaning a worker can receive the same message twice if a network hiccup occurs right before acknowledgment.

Make every consumer **idempotent** using an idempotency key stored in your database:

```ts
export async function processPaymentWebhook(event: {
  id: string;
  orderId: string;
  amountCents: number;
}) {
  const inserted = await db.query(
    `INSERT INTO processed_events (event_id, processed_at)
     VALUES ($1, NOW())
     ON CONFLICT (event_id) DO NOTHING
     RETURNING event_id`,
    [event.id]
  );

  if (inserted.rowCount === 0) {
    return; // Already processed safely
  }

  await markOrderPaid(event.orderId, event.amountCents);
}
```

### Dead-Letter Queues (DLQ)

Configure a maximum retry limit (for example, 5 attempts with exponential backoff). If a poison message still fails, move it automatically to a **Dead-Letter Queue** and alert engineers—never let one malformed payload block healthy jobs behind it.

## Rate Limiting Algorithms

Rate limiting prevents abusive traffic, runaway client loops, and noisy neighbors from exhausting CPU, database connections, or paid API quotas.

| Algorithm | How It Works | Trade-Off |
| --- | --- | --- |
| **Fixed Window** | Counts requests per clock minute/hour | Simple, but allows `2x` bursts right at window boundaries |
| **Sliding Window Log / Counter** | Tracks rolling window smoothly across time | Accurate boundary control with low Redis memory overhead |
| **Token Bucket** | Refills tokens at a steady rate up to a max burst | Ideal for APIs—allows short legitimate bursts while capping sustained rate |
| **Leaky Bucket** | Processes requests at a strict constant outflow rate | Smooths spiky traffic into steady downstream load |

### Standard HTTP Rate-Limit Responses

When rejecting a request with `429 Too Many Requests`, return standard headers so well-behaved clients back off gracefully:

```http
HTTP/1.1 429 Too Many Requests
Retry-After: 30
X-RateLimit-Limit: 100
X-RateLimit-Remaining: 0
Content-Type: application/json

{
  "error": "rate_limit_exceeded",
  "message": "Too many requests. Please retry after 30 seconds."
}
```

## The Transactional Outbox Pattern

A classic distributed-systems bug occurs when your service commits a database write and then crashes before publishing the event to the queue. The **Transactional Outbox** pattern fixes this by inserting the event into an `outbox_events` table inside the **same database transaction**, and having a lightweight relay worker publish pending outbox rows to the broker reliably.
