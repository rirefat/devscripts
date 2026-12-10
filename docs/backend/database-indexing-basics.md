---
title: 'Database Indexing and Query Performance Basics'
date: '2026-12-10'
parent: null
order: 10
author: 'Rafiul Refat'
category: 'backend'
section: 'Backend'
tags: ["backend", "databases", "sql", "indexing", "performance"]
---

## Introduction

A query that runs in 4 milliseconds with 1,000 test rows can grind to a 9-second halt once your production table reaches 5 million rows. In almost every case, the difference between a sluggish app and a snappy one comes down to **database indexing**.

Think of an index like the alphabetical index at the back of a textbook: instead of flipping through every single page from page 1 to page 800 (a **Full Table Scan**), you jump straight to the exact page number in milliseconds.

## How a B-Tree Index Works

The default index in PostgreSQL, MySQL, and SQLite is a **B-Tree (Balanced Tree)**. It stores indexed column values in sorted order alongside pointers to the matching table rows, reducing lookup time from `O(N)` to `O(log N)`.

B-Tree indexes accelerate:
- Exact equality lookups (`WHERE email = 'user@example.com'`)
- Range queries (`WHERE created_at >= '2026-12-01'`)
- Sorting (`ORDER BY created_at DESC`)
- Prefix text matching (`WHERE slug LIKE 'next%'`)

## Composite Indexes and the Leftmost Prefix Rule

When queries filter by multiple columns, a **composite index** on `(tenant_id, status, created_at)` is dramatically faster than three separate single-column indexes.

However, column order matters because of the **Leftmost Prefix Rule**:

```sql
CREATE INDEX idx_orders_tenant_status_created
ON orders (tenant_id, status, created_at DESC);
```

| Query Filter | Uses Index Efficiently? | Why |
| --- | --- | --- |
| `WHERE tenant_id = 5` | Yes | Matches leftmost column |
| `WHERE tenant_id = 5 AND status = 'paid'` | Yes | Matches first two columns |
| `WHERE tenant_id = 5 AND status = 'paid' ORDER BY created_at DESC` | Yes (optimal!) | Filters + sorts in one index scan |
| `WHERE status = 'paid'` | No | Skips leftmost column `tenant_id` |

> **Rule of thumb for composite indexes**: Put **equality columns (`=`) first**, followed by **range/sort columns (`>`, `<`, `ORDER BY`)**.

## Always Verify with `EXPLAIN ANALYZE`

Never guess whether your database is using an index—ask the query planner directly:

```sql
EXPLAIN ANALYZE
SELECT id, total_cents, created_at
FROM orders
WHERE tenant_id = 42 AND status = 'paid'
ORDER BY created_at DESC
LIMIT 20;
```

Look for **`Index Scan`** or **`Index Only Scan`** in the output rather than **`Seq Scan`** (Sequential / Full Table Scan) on large tables.

## Common Indexing Pitfalls

1. **Wrapping indexed columns in functions**: `WHERE LOWER(email) = 'a@b.com'` bypasses a normal index on `email`. Create an expression index (`ON users (LOWER(email))`) or store normalized values.
2. **Leading wildcards**: `WHERE title LIKE '%react%'` cannot use a standard B-Tree index; use Full-Text Search (`tsvector` + GIN) or trigram indexes (`pg_trgm`) instead.
3. **Over-indexing write-heavy tables**: Every `INSERT`, `UPDATE`, and `DELETE` must update every index on the table. Keep only indexes that actually serve real queries, and drop unused ones.
4. **Forgetting foreign key indexes**: PostgreSQL automatically indexes `PRIMARY KEY` and `UNIQUE` constraints, **not** `FOREIGN KEY` columns—add indexes on foreign keys used in `JOIN`s and cascading deletes.

## Conclusion

Strategic indexing is the highest-ROI performance lever in backend engineering. Order composite columns carefully (equality before range), verify query plans with `EXPLAIN ANALYZE`, and avoid unnecessary duplicate indexes to keep both reads and writes fast as your data scales.
