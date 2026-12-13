---
title: 'Cloud Deployment, Logging, and Observability Basics'
date: '2026-12-14'
parent: null
order: 2
author: 'Rafiul Refat'
category: 'devops'
section: 'DevOps & Cloud'
tags: ['devops', 'cloud', 'observability', 'logging', 'monitoring', 'deployment']
---

Shipping code to production is only half the job—knowing *how* your application behaves for real users and being able to roll back safely when something breaks is what separates fragile side projects from production-grade systems.

## Safe Deployment Strategies

| Strategy | How It Rolls Out | Rollback Speed | Best For |
| --- | --- | --- | --- |
| **Rolling Update** | Replaces instances gradually in small batches | Minutes (re-deploy previous image) | Standard stateless APIs and web apps |
| **Blue–Green** | Runs full new environment (`green`) alongside `blue`, then flips router | Instant (flip traffic back to `blue`) | Zero-downtime releases needing instant fallback |
| **Canary Release** | Routes 1–5% of live traffic to the new version, monitors errors, then ramps up | Instant | High-traffic services catching subtle production regressions |

### Twelve-Factor Configuration Essentials

- **Build once, deploy everywhere**: Never rebuild separate container images for staging and production; inject environment-specific configuration via environment variables at runtime.
- **Graceful shutdown (`SIGTERM`)**: When a cloud platform scales down or deploys a new release, catch `SIGTERM`, stop accepting new HTTP connections, finish in-flight requests, close database pools cleanly, and exit `0`.

## The Three Pillars of Observability

Observability answers *"why is this slow or failing right now?"* without deploying debug print statements:

1. **Structured Logs**: Discrete, timestamped JSON records of what happened during a request or background job.
2. **Metrics**: Aggregated numerical time series (request rate, error percentage, `p95`/`p99` latency, CPU, memory, DB pool saturation).
3. **Distributed Traces**: End-to-end timelines linking a single user request across load balancer, API handlers, SQL queries, cache lookups, and external HTTP calls via a shared `trace_id`.

### Writing Useful Structured Logs

Plain text logs like `console.log("Error fetching user")` are nearly impossible to filter at scale. Emit single-line JSON logs with consistent keys and a per-request `requestId`:

```ts
export function logEvent(
  level: "info" | "warn" | "error",
  event: string,
  context: Record<string, unknown>
) {
  const entry = {
    timestamp: new Date().toISOString(),
    level,
    event,
    ...context,
  };
  process.stdout.write(`${JSON.stringify(entry)}\n`);
}

// Example usage inside a request handler
logEvent("error", "checkout.payment_failed", {
  requestId: "req_8f2c1a",
  orderId: "ord_10492",
  providerStatus: 502,
  durationMs: 1420,
});
```

Never log passwords, session cookies, API keys, credit card numbers, or raw personally identifiable information (PII).

## Alert on Symptoms, Not Noise

Configure alerts around **Golden Signals** that directly impact users:

- **Latency**: `p95` response time exceeding your SLO (e.g., `> 500ms` for 5 minutes).
- **Errors**: `5xx` error rate spiking above `1%`.
- **Traffic**: Sudden unexpected drop to zero (often indicates DNS, TLS, or routing failure).
- **Saturation**: Database connection pool `> 85%` full or disk usage `> 80%`.

Keep alerts actionable: every alert should wake someone up only when human intervention is required, and should link directly to a dashboard and runbook.
