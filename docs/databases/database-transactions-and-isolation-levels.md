---
title: 'Database Transactions, ACID, and Isolation Levels Explained'
date: '2026-12-13'
parent: null
order: 3
author: 'Rafiul Refat'
category: 'databases'
section: 'Databases'
tags: ['databases', 'sql', 'transactions', 'acid', 'postgresql', 'concurrency']
---

Understand how database transactions, ACID properties, and SQL isolation levels prevent race conditions, lost updates, and corrupted balances in concurrent web applications.

## Why Concurrency Breaks Naive SQL Code

When two users click "Buy" on the last item in stock at the exact same millisecond, separate `SELECT` and `UPDATE` queries can both read `stock = 1`, both succeed, and oversell inventory to `-1`. **Database transactions** group multiple reads and writes into a single logical unit of work so your data stays consistent under heavy concurrency.

## ACID Properties in Plain English

| Property | What It Guarantees | Real-World Example |
| --- | --- | --- |
| **Atomicity** | All statements succeed together or roll back completely | Debiting account A and crediting account B never leaves half a transfer |
| **Consistency** | Every committed state obeys constraints, keys, and checks | A `CHECK (balance >= 0)` constraint rejects any overdraft transaction |
| **Isolation** | Concurrent transactions do not corrupt each other's intermediate state | Two concurrent checkouts cannot both spend the same promo code |
| **Durability** | Committed writes survive power loss or server crashes | PostgreSQL flushes changes to its Write-Ahead Log (WAL) before confirming `COMMIT` |

## The Four SQL Isolation Levels

Stronger isolation prevents more subtle concurrency anomalies, at the cost of extra locking or retry overhead.

| Isolation Level | Dirty Read | Non-Repeatable Read | Phantom Read | Serialization Anomaly |
| --- | --- | --- | --- | --- |
| `READ UNCOMMITTED` | Possible | Possible | Possible | Possible |
| `READ COMMITTED` *(PostgreSQL default)* | Prevented | Possible | Possible | Possible |
| `REPEATABLE READ` *(MySQL InnoDB default)* | Prevented | Prevented | Prevented in PG | Possible (write skew) |
| `SERIALIZABLE` | Prevented | Prevented | Prevented | Prevented |

### What Each Anomaly Actually Means

- **Dirty Read**: Reading uncommitted changes from another transaction that later rolls back.
- **Non-Repeatable Read**: Reading the same row twice inside one transaction and getting two different values because another transaction committed in between.
- **Phantom Read**: Re-running a range query (`WHERE status = 'pending'`) and seeing newly inserted rows appear mid-transaction.
- **Write Skew**: Two transactions read overlapping data, make disjoint writes based on what they read, and together violate a business rule (for example, leaving zero on-call doctors on shift).

## Solving Race Conditions Safely in Practice

### 1. Atomic Conditional Updates (Best First Choice)

Whenever possible, push the guard condition directly into a single `UPDATE` statement so the database locks the row atomically:

```sql
UPDATE products
SET stock = stock - 1
WHERE id = $1 AND stock > 0
RETURNING id, stock;
```

If zero rows are returned, the item was already sold out—no race condition, no complex locking.

### 2. Pessimistic Locking (`SELECT ... FOR UPDATE`)

When you need to read a row, run multi-table checks, and then update it, lock the target row inside a transaction:

```sql
BEGIN;

SELECT id, balance_cents
FROM wallets
WHERE user_id = $1
FOR UPDATE;

-- Safe to validate balance and insert ledger entry while row lock is held
UPDATE wallets
SET balance_cents = balance_cents - $2
WHERE user_id = $1 AND balance_cents >= $2;

INSERT INTO wallet_ledger (user_id, delta_cents)
VALUES ($1, -$2);

COMMIT;
```

### 3. Optimistic Concurrency Control (Version Column)

For user-edited records (like CMS pages or settings forms) where holding a DB lock across human think-time is impossible, add a `version` integer column:

```sql
UPDATE documents
SET body = $1, version = version + 1
WHERE id = $2 AND version = $3;
```

If `rowCount === 0`, another user saved a newer revision first—return `409 Conflict` and ask the client to refresh or merge.

## Preventing Deadlocks and Long Locks

1. **Always acquire locks in a deterministic order** (for example, sort account IDs ascending before locking two accounts in a transfer).
2. **Never call external HTTP APIs (Stripe, LLMs, webhooks) inside an open database transaction**—a slow third-party call holds row locks and exhausts your connection pool.
3. **Keep transactions short and configure `lock_timeout` and `statement_timeout`** so stuck queries fail cleanly instead of queuing every request behind them.

## Key Takeaways

- Start with **atomic conditional `UPDATE`s** for counters, inventory, and quotas.
- Use **`SELECT ... FOR UPDATE`** for short multi-step financial mutations, and **optimistic versioning** for long-lived user edits.
- Upgrade to `REPEATABLE READ` or `SERIALIZABLE` (with application-level retry on serialization error `40001`) when strict cross-row invariants matter.
