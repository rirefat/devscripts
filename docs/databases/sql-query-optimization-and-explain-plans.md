---
title: 'SQL Query Optimization and Reading EXPLAIN ANALYZE Plans'
date: '2026-12-13'
parent: null
order: 5
author: 'Rafiul Refat'
category: 'databases'
section: 'Databases'
tags: ['databases', 'sql', 'performance', 'explain-analyze', 'postgresql']
---

Master SQL query optimization by learning how to read EXPLAIN ANALYZE plans, eliminate N+1 queries, fix slow OFFSET pagination, and design covering indexes that scale.

## Stop Guessing—Measure with `EXPLAIN ANALYZE`

Most slow queries are not fixed by buying bigger hardware; they are fixed by inspecting the execution plan. In PostgreSQL, `EXPLAIN (ANALYZE, BUFFERS)` runs the query and reports the exact time, row counts, and disk/memory pages touched at every step:

```sql
EXPLAIN (ANALYZE, BUFFERS)
SELECT id, total_cents, created_at
FROM orders
WHERE customer_id = 42 AND status = 'paid'
ORDER BY created_at DESC
LIMIT 20;
```

### Red Flags to Spot Immediately in an Execution Plan

| Plan Signal | What It Means | Likely Fix |
| --- | --- | --- |
| `Seq Scan` on a large table | Reading every single row from disk/RAM | Add a selective B-Tree or partial index matching the `WHERE` clause |
| `Rows Removed by Filter` (thousands+) | Index matched too broadly, then discarded most rows | Add a composite index matching all filter columns |
| `External Merge Disk` sort | Sorting spilled out of `work_mem` onto disk | Match the `ORDER BY` column at the tail of your composite index |
| Huge gap between estimated & actual rows | Outdated table statistics misled the planner | Run `ANALYZE table_name;` and check data skew |
| `Buffers: shared read=...` | Cache misses reading cold pages from storage | Reduce row width, use covering indexes (`INCLUDE`), or tune `shared_buffers` |

## Five High-Impact SQL Optimization Patterns

### 1. Eliminate the N+1 Query Problem

Fetching 50 posts in 1 query and then running 50 separate queries in a loop to load each post's author crushes database throughput:

```sql
-- Slow: 1 query for posts + N queries for authors
-- Fast: 1 query using JOIN (or 2 batched queries using WHERE id = ANY($1))
SELECT p.id, p.title, u.name AS author_name
FROM posts p
JOIN users u ON u.id = p.author_id
ORDER BY p.created_at DESC
LIMIT 50;
```

### 2. Replace Deep `OFFSET` Pagination with Keyset (Cursor) Pagination

`OFFSET 100000 LIMIT 20` forces the database to scan and discard 100,000 rows before returning 20. **Keyset pagination** jumps straight to the next page in constant `O(log N)` time:

```sql
-- Requires composite index on (created_at DESC, id DESC)
SELECT id, title, created_at
FROM articles
WHERE (created_at, id) < ($1, $2)
ORDER BY created_at DESC, id DESC
LIMIT 20;
```

### 3. Keep Indexed Columns "SARGable" (Search-Argument-Able)

Wrapping an indexed column inside a function prevents the query planner from using a standard B-Tree index:

```sql
-- Bad: prevents index usage on created_at
SELECT * FROM orders
WHERE EXTRACT(YEAR FROM created_at) = 2026;

-- Good: uses a fast index range scan
SELECT * FROM orders
WHERE created_at >= '2026-01-01T00:00:00Z'
  AND created_at <  '2027-01-01T00:00:00Z';
```

### 4. Select Only the Columns You Need

Avoid `SELECT *` in production queries. Requesting only needed columns reduces network payload size, avoids fetching large `TOAST`ed text/JSON blobs, and unlocks **Index-Only Scans** when paired with `INCLUDE`:

```sql
CREATE INDEX idx_orders_customer_recent
ON orders (customer_id, created_at DESC)
INCLUDE (total_cents, status);
```

### 5. Use `EXISTS` Instead of `COUNT(*)` for Presence Checks

When you only need to know whether at least one matching row exists, `EXISTS` stops immediately at the first match instead of counting every matching row:

```sql
SELECT EXISTS (
  SELECT 1
  FROM subscriptions
  WHERE user_id = $1 AND status = 'active'
) AS has_active_subscription;
```

## Ongoing Monitoring with `pg_stat_statements`

Enable `pg_stat_statements` in PostgreSQL to rank queries by **total cumulative execution time** (`total_exec_time`). A 15ms query called 10,000 times per minute often costs more CPU than a single 2-second admin report—always optimize the highest total-time offenders first.
