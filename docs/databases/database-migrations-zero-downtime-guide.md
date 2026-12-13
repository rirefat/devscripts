---
title: 'Zero-Downtime Database Migrations: Expand-and-Contract Guide'
date: '2026-12-13'
parent: null
order: 4
author: 'Rafiul Refat'
category: 'databases'
section: 'Databases'
tags: ['databases', 'migrations', 'postgresql', 'zero-downtime', 'devops']
---

Learn how to run zero-downtime database schema migrations in production using the expand-and-contract pattern, batched backfills, and lock-safe PostgreSQL operations.

## Why Naive Migrations Take Production Down

Running `ALTER TABLE` or `CREATE INDEX` directly during a deployment often works instantly on a 500-row staging database—and locks every live request for 10 minutes on a 50-million-row production table. Even worse, during a rolling deployment, **old and new versions of your application run simultaneously against the same database schema**.

If a migration renames or drops a column before old app instances finish draining traffic, live users immediately hit `500 Internal Server Error`.

## The Expand-and-Contract Pattern

Zero-downtime migrations break every breaking schema change into three backward-compatible phases:

| Phase | Database Change | Application Behavior | Safe to Roll Back? |
| --- | --- | --- | --- |
| **1. Expand** | Add new nullable column or table alongside the old one | Deploy app writing to **both** old and new columns, reading from old | Yes |
| **2. Migrate** | Backfill historical rows in small batches; add `NOT VALID` constraints & concurrent indexes | Switch reads to the new column once backfill completes | Yes |
| **3. Contract** | Drop old triggers, dual-write code, and legacy column | App reads and writes exclusively to the new column | After grace period |

## Step-by-Step Example: Renaming `full_name` to `display_name`

Never run `ALTER TABLE users RENAME COLUMN full_name TO display_name;` on a live zero-downtime system. Follow the safe sequence instead:

### Step 1: Expand Schema

```sql
-- Fast metadata-only operation in PostgreSQL (no table rewrite)
ALTER TABLE users
ADD COLUMN display_name TEXT;
```

Deploy application code that writes both `full_name` and `display_name` on every insert and update.

### Step 2: Backfill in Safe Batches

Updating millions of rows in one giant `UPDATE` locks rows, bloats dead tuples, and stalls replication. Backfill in chunks of 1,000–5,000 rows with a brief pause between batches:

```sql
UPDATE users
SET display_name = full_name
WHERE id IN (
  SELECT id
  FROM users
  WHERE display_name IS NULL
  ORDER BY id
  LIMIT 2000
);
```

### Step 3: Validate Constraints Without Blocking Writes

Adding a `NOT NULL` constraint directly scans the entire table under an `ACCESS EXCLUSIVE` lock. Use PostgreSQL's two-step `NOT VALID` check constraint pattern instead:

```sql
-- 1. Metadata-only lock: enforces rule for new/updated rows immediately
ALTER TABLE users
ADD CONSTRAINT users_display_name_not_null
CHECK (display_name IS NOT NULL) NOT VALID;

-- 2. Scans existing rows under a lighter SHARE UPDATE EXCLUSIVE lock (reads & writes continue)
ALTER TABLE users
VALIDATE CONSTRAINT users_display_name_not_null;
```

### Step 4: Contract Safely

Once every running application instance reads and writes `display_name` exclusively (and you no longer need to roll back to the previous release), remove the legacy column:

```sql
ALTER TABLE users
DROP COLUMN full_name;
```

## Dangerous Operations vs. Lock-Safe Alternatives

| Operation | Risk on Large Tables | Lock-Safe Alternative |
| --- | --- | --- |
| `CREATE INDEX` | Blocks all `INSERT`, `UPDATE`, `DELETE` until build completes | `CREATE INDEX CONCURRENTLY` (run outside a transaction block) |
| `ADD COLUMN ... NOT NULL` (no default) | Fails or requires table scan | Add nullable first, backfill, then add `CHECK (...) NOT VALID` + `VALIDATE` |
| `ALTER COLUMN ... TYPE` | Rewrites entire table under exclusive lock | Expand with a new column, dual-write, backfill, swap, contract |
| Unbounded `LOCK` wait | Queues every incoming query behind the migration | Always set `SET lock_timeout = '2s';` and retry safely |

## Migration Safety Checklist

1. **Always set `lock_timeout`** (e.g., `2s`) at the top of every migration script so a blocked `ALTER TABLE` aborts harmlessly instead of causing a lock queue pile-up.
2. **Keep migrations separate from app startup**—run them as a dedicated CI/CD pre-deploy job, never inside container boot scripts where 10 replicas race to migrate at once.
3. **Test against realistic row counts** (a production-sized anonymized dump) to spot slow index builds or table rewrites before release day.
