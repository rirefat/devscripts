---
title: 'Background Jobs, Distributed Cron, and Worker Queues in Production'
date: '2026-12-30'
parent: null
order: 17
author: 'Rafiul Refat'
category: 'backend'
section: 'Backend'
tags: ['backend', 'queues', 'cron', 'workers', 'reliability', 'architecture']
---

Design reliable background job workers and distributed scheduled tasks without duplicate billing runs, stuck locks, memory bloat, or silently dropped queue payloads.

## Why `node-cron` Inside Multi-Replica Web Servers Breaks

Running an in-process scheduler (`cron.schedule("0 0 * * *", sendDailyInvoices)`) works on a single development machine—until you scale to 4 production replicas behind a load balancer and accidentally send every customer **4 duplicate invoices at midnight**.

Production systems decouple **scheduling**, **queuing**, and **worker execution**.

## Choosing the Right Background Job Architecture

| Approach | Examples | Best For | Key Strength |
| --- | --- | --- | --- |
| **PostgreSQL-Backed Queue** | Graphile Worker, pg-boss, `SKIP LOCKED` | Small-to-medium apps already on Postgres | Enqueue jobs inside the **same ACID DB transaction** as app writes |
| **Redis-Backed Queue** | BullMQ, Sidekiq, Celery | High-throughput web apps (thousands of jobs/sec) | Low latency, delayed jobs, rate-limited queues, built-in retries |
| **Managed Durable Workflows** | Temporal, Inngest, Trigger.dev | Long-running multi-step workflows (hours/days) | Survives crashes mid-step with automatic state replay |
| **Cloud Scheduled Triggers** | Kubernetes CronJob, EventBridge, Cloud Scheduler | Periodic batch jobs & cleanups | Guarantees single schedule trigger per interval |

## Zero-Dependency Queue Pattern with PostgreSQL `SKIP LOCKED`

If you do not want to manage an extra Redis broker yet, PostgreSQL's `FOR UPDATE SKIP LOCKED` turns a regular table into a rock-solid concurrent job queue where multiple workers never claim the same job:

```sql
WITH next_job AS (
  SELECT id
  FROM background_jobs
  WHERE status = 'queued'
    AND run_at <= NOW()
  ORDER BY run_at ASC
  FOR UPDATE SKIP LOCKED
  LIMIT 1
)
UPDATE background_jobs j
SET status = 'running',
    locked_at = NOW(),
    attempts = j.attempts + 1
FROM next_job
WHERE j.id = next_job.id
RETURNING j.*;
```

## Five Essential Production Worker Rules

### 1. Pass Small IDs, Never Giant Payloads

Store `{ "invoiceId": "inv_4812" }` in the queue—not a 2 MB base64 PDF or stale user object. The worker fetches fresh authoritative state from the database at execution time, keeping queue memory tiny and avoiding stale-data bugs.

### 2. Separate Fast and Slow Queues (Prevent Head-of-Line Blocking)

If a single queue handles both **password-reset emails (200ms)** and **10,000-row CSV exports (45s)**, one bulk export spike delays password resets by 20 minutes. Split workers into priority queues: `critical` (auth/webhooks), `default` (notifications), and `bulk` (exports/syncs).

### 3. Enforce Job Timeouts & Stuck-Job Sweeps

Always set a per-job visibility timeout (e.g., 5 minutes). If a worker container gets OOM-killed mid-job, a sweeper automatically returns jobs stuck in `running` past their lease back to `queued` (or moves them to a dead-letter table once `attempts >= maxAttempts`).

### 4. Make Every Distributed Cron Task Idempotent

Even cloud schedulers occasionally fire a cron trigger twice. Guard every periodic job with a deterministic **period key** (`daily-digest:2026-12-30` stored in a `UNIQUE` table column) so a second trigger exits harmlessly.

### 5. Drain Workers Gracefully on `SIGTERM`

When deploying new code, stop polling for new jobs immediately on `SIGTERM`, wait for currently executing jobs to finish within the shutdown grace window, and exit `0`—preventing half-finished work on every deploy.
