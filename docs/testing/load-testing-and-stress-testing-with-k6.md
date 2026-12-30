---
title: 'Load Testing and Stress Testing Web APIs with k6'
date: '2026-12-30'
parent: null
order: 7
author: 'Rafiul Refat'
category: 'testing'
section: 'Testing & QA'
tags: ['testing', 'k6', 'load-testing', 'performance', 'qa', 'backend']
---

Find database connection limits, memory leaks, and tail-latency bottlenecks before launch day by writing realistic load, spike, and soak tests for your APIs with Grafana k6.

## Why Functional Tests Miss Production Bottlenecks

An API endpoint that passes every unit and Playwright test in 25ms under a single user can completely collapse at 200 concurrent users due to missing indexes, exhausted PostgreSQL connection pools, event-loop blocking, or uncached `N+1` queries. **Load testing** exposes your real capacity ceiling safely in staging before customers hit it in production.

## The Four Essential Performance Test Types

| Test Type | Traffic Shape | Question It Answers |
| --- | --- | --- |
| **Smoke Test** | 1–5 virtual users for 1 minute | Does the test script work cleanly with zero errors? |
| **Load Test** | Steady ramp to expected peak traffic (10–30 min) | Do `p95` latency and error rates stay within our SLO at peak load? |
| **Stress / Spike Test** | Sudden 5x–10x surge beyond expected capacity | Where does the system break, and does it recover cleanly afterward? |
| **Soak (Endurance) Test** | Moderate load sustained for 2–12 hours | Are there slow memory leaks, growing DB locks, or disk/FD exhaustion? |

## Writing a Realistic k6 Load Test Script

Grafana **k6** is a lightweight Go binary that runs clean JavaScript/TypeScript load scripts with built-in SLO thresholds (`thresholds`) that fail CI automatically when latency or errors regress:

```js
import http from "k6/http";
import { check, sleep } from "k6";

export const options = {
  stages: [
    { duration: "1m", target: 50 },   // Ramp up to 50 concurrent users
    { duration: "3m", target: 50 },   // Hold steady load
    { duration: "1m", target: 150 },  // Short peak burst
    { duration: "1m", target: 0 },    // Ramp down cleanly
  ],
  thresholds: {
    http_req_failed: ["rate<0.01"],          // < 1% errors
    http_req_duration: ["p(95)<300", "p(99)<600"], // p95 < 300ms, p99 < 600ms
  },
};

const BASE_URL = __ENV.BASE_URL || "http://127.0.0.1:3000";

export default function () {
  const res = http.get(`${BASE_URL}/search-index.json`, {
    headers: { Accept: "application/json" },
  });

  check(res, {
    "status is 200": (r) => r.status === 200,
    "body is non-empty": (r) => (r.body?.length ?? 0) > 100,
  });

  // Realistic human think time between actions
  sleep(1);
}
```

Run it locally or in CI with a single command:

```bash
k6 run -e BASE_URL=https://staging.example.com load-test.js
```

## Five Load Testing Mistakes That Give Misleading Results

1. **Testing only one static ID (`/products/1`)**: A single ID stays 100% warm in PostgreSQL and Redis caches, hiding real disk I/O and cache-miss behavior. Rotate realistic datasets across thousands of distinct IDs and search queries.
2. **Looking only at average latency**: An average of `45ms` can hide a `p99` of `4.2 seconds` affecting 1 in 100 requests. Always monitor **`p50`, `p95`, and `p99`** alongside throughput and error rate.
3. **Ignoring the load generator itself**: Running 2,000 virtual users from a throttled laptop over Wi-Fi measures your laptop's CPU and router, not your server. Watch the load generator's CPU and ephemeral ports.
4. **Testing against a tiny 100-row database**: Seed staging with production-like row counts before measuring query latency—an unindexed scan on 100 rows takes 0.2ms, while on 5 million rows it takes 8 seconds.
5. **Forgetting to watch backend telemetry during the run**: Always pair a k6 run with live CPU, RAM, GC pauses, DB pool wait count, and slow-query dashboards so you immediately see *which* resource saturated first.
