---
title: 'System Design Fundamentals: Scaling Web Apps'
date: '2026-12-14'
parent: null
order: 1
author: 'Rafiul Refat'
category: 'system design'
section: 'System Design'
tags: ['system-design', 'scalability', 'architecture', 'load-balancing', 'caching']
---

System design is the discipline of turning a working single-server application into a reliable, fast, cost-efficient system under real-world traffic and failure conditions. The best architectures evolve incrementally—solving real bottlenecks rather than adding distributed complexity prematurely.

## Vertical vs. Horizontal Scaling

- **Vertical scaling (scale up)**: Add more CPU, RAM, or faster NVMe storage to an existing machine. It requires zero code changes and takes you surprisingly far—modern single servers comfortably handle thousands of requests per second.
- **Horizontal scaling (scale out)**: Run multiple stateless instances behind a load balancer. It eliminates single points of failure and lets capacity grow beyond any single machine's hardware ceiling.

### The Stateless Application Rule

To scale horizontally, never store user sessions, uploaded files, or in-flight job state on local server memory or disk:

- Move **sessions & hot cache** to a shared store like Redis.
- Move **user uploads & static assets** to object storage (S3/R2) served via a CDN.
- Keep **application servers stateless** so any instance can handle any request and be replaced automatically.

## Anatomy of a Scalable Web Architecture

As traffic grows, requests typically flow through distinct layers, each absorbing load before it reaches your primary database:

| Layer | Role | Failure Protection |
| --- | --- | --- |
| **CDN / Edge** | Serves static assets and cacheable HTML close to users | Absorbs traffic spikes and DDoS bursts |
| **Load Balancer** | Distributes traffic across healthy app servers, terminates TLS | Health checks remove crashed instances automatically |
| **Stateless App Tier** | Executes business logic, auth, and API orchestration | Auto-scales horizontally on CPU/latency metrics |
| **Distributed Cache** | Serves frequent reads in `< 2ms` | Reduces database read load by 80–95% |
| **Primary DB + Read Replicas** | Persists authoritative state; replicas offload read queries | Automated failover and point-in-time recovery |
| **Async Workers + Queue** | Handles emails, webhooks, PDFs, and AI calls off the request path | Retries with dead-letter queues prevent lost jobs |

## Understanding Latency Numbers

Knowing rough latency orders of magnitude helps you spot bottlenecks immediately:

| Operation | Typical Latency |
| --- | --- |
| In-memory lookup (RAM) | `~100 ns` |
| Redis cache hit (same region) | `0.5 – 2 ms` |
| Indexed PostgreSQL query (same region) | `2 – 15 ms` |
| Cross-region network round trip | `50 – 150 ms` |
| Third-party API / LLM call | `300 ms – 5 s` |

## Reliability Patterns Every Engineer Should Know

### Timeouts, Retries, and Backoff

Every outbound network call must have an explicit timeout. When retrying transient failures (`502`, `503`, `429`), use **exponential backoff with jitter** so thousands of clients do not retry in lockstep and cause a thundering herd:

```ts
export async function fetchWithRetry(
  url: string,
  attempts = 3,
  baseDelayMs = 200
): Promise<Response> {
  for (let attempt = 0; attempt < attempts; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);

    try {
      const res = await fetch(url, { signal: controller.signal });
      clearTimeout(timer);
      if (res.ok || (res.status >= 400 && res.status < 500 && res.status !== 429)) {
        return res;
      }
    } catch (err) {
      clearTimeout(timer);
      if (attempt === attempts - 1) throw err;
    }

    const jitter = Math.random() * baseDelayMs;
    const delay = baseDelayMs * 2 ** attempt + jitter;
    await new Promise((resolve) => setTimeout(resolve, delay));
  }
  throw new Error("Exhausted retry attempts");
}
```

### Circuit Breakers and Graceful Degradation

If a downstream recommendation service or third-party API starts timing out consistently, open a **circuit breaker** to fail fast and serve cached or fallback data instead of tying up every worker thread waiting on timeouts.

## Modular Monolith Before Microservices

Microservices solve organizational scaling problems (dozens of independent teams) at the cost of network hops, distributed tracing, versioned contracts, and eventual consistency. Start with a **well-structured modular monolith** with clear internal module boundaries, and extract a service only when a component has genuinely distinct scaling, deployment, or compliance needs.
