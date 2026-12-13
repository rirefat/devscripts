---
title: 'SQL & Relational Schema Design Essentials'
date: '2026-12-14'
parent: null
order: 1
author: 'Rafiul Refat'
category: 'databases'
section: 'Databases'
tags: ['databases', 'sql', 'postgresql', 'schema-design', 'normalization']
---

Good relational schema design prevents entire categories of application bugs before a single API endpoint is written. When tables, constraints, and relationships accurately model your domain, the database enforces data integrity automatically instead of relying on fragile application-side checks.

## Core Principles of Relational Modeling

A relational database stores data in structured tables where each row represents a single entity and columns define typed attributes.

### Primary Keys and Surrogate IDs

Every table should define a stable primary key that never changes over a row's lifetime:

- **Auto-incrementing integers (`BIGINT GENERATED ALWAYS AS IDENTITY`)**: Compact (8 bytes), sequential for B-Tree index locality, and fast for joins.
- **UUIDv7 (time-ordered UUIDs)**: Globally unique across distributed services while preserving chronological B-Tree insert performance—prefer UUIDv7 over random UUIDv4 for high-write primary keys.
- **Natural keys (e.g., email addresses)**: Avoid using mutable user data as a primary key; enforce uniqueness with a `UNIQUE` constraint instead.

### Foreign Keys and Referential Integrity

Foreign keys guarantee that child rows never point to deleted or nonexistent parent records:

```sql
CREATE TABLE organizations (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE projects (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  organization_id BIGINT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'archived')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (organization_id, name)
);

CREATE INDEX idx_projects_org_status ON projects (organization_id, status);
```

Notice two critical details:

1. **Always index foreign key columns** (`organization_id`) — PostgreSQL does not automatically create indexes on foreign keys, so joins and `ON DELETE CASCADE` operations will otherwise trigger sequential scans.
2. **Use `CHECK` constraints** for small, closed sets of allowed states so invalid values cannot enter via scripts or migrations.

## Normalization vs. Pragmatic Denormalization

Normalization eliminates redundant data so updates happen in one place. Most production web applications target **Third Normal Form (3NF)**.

| Normal Form | Rule | Practical Benefit |
| --- | --- | --- |
| `1NF` | Atomic column values; no comma-separated lists | Enables indexing, filtering, and clean joins |
| `2NF` | Non-key columns depend on the entire primary key | Prevents duplicate attributes in join tables |
| `3NF` | Non-key columns depend only on the primary key | Avoids update anomalies when parent data changes |

### When to Denormalize Intentionally

Denormalize **only after measuring** a real read bottleneck, and keep the source of truth normalized:

- **Point-in-time snapshots**: Store `unit_price_cents` on `order_items` even though `products` has a `price_cents` column, because historical invoices must not change when product prices update.
- **Cached counters or materialized views**: Precompute expensive dashboards or counts when read latency matters more than strict real-time consistency.

## Transactions and ACID Guarantees

Wrap multi-step state changes in an explicit transaction so partial failures roll back cleanly:

```sql
BEGIN;

UPDATE accounts
SET balance_cents = balance_cents - 5000
WHERE id = 101 AND balance_cents >= 5000;

INSERT INTO ledger_entries (account_id, delta_cents, reason)
VALUES (101, -5000, 'invoice_payment');

COMMIT;
```

- **Atomicity**: Either every statement succeeds or none take effect.
- **Consistency**: Constraints, types, and triggers hold before and after the transaction.
- **Isolation**: Concurrent transactions do not corrupt each other's state.
- **Durability**: Once committed, data survives power loss or crashes via write-ahead logging (WAL).

## Safe Schema Migrations in Production

Changing live tables requires zero-downtime discipline:

1. **Expand first**: Add nullable columns or new tables without breaking currently deployed app instances.
2. **Backfill in batches**: Update existing rows in small chunks (e.g., 5,000 rows per transaction) to avoid long table locks and replication lag.
3. **Create indexes concurrently**: Use `CREATE INDEX CONCURRENTLY` in PostgreSQL so writes are not blocked.
4. **Contract last**: Drop legacy columns only after every running application instance stops reading or writing them.

## Common Schema Pitfalls to Avoid

- Storing money as `FLOAT` or `DOUBLE` instead of integer minor units (`BIGINT` cents) or `NUMERIC(12, 2)`.
- Using `TIMESTAMP` without time zone instead of `TIMESTAMPTZ` (always store UTC).
- Relying on soft deletes (`deleted_at`) everywhere without accounting for `UNIQUE` constraints (use partial unique indexes: `WHERE deleted_at IS NULL`).
- Overusing `JSONB` for core relational fields that need frequent joins, foreign keys, and strict validation.
