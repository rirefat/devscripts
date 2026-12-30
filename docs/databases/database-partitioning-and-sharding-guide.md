---
title: 'Database Partitioning vs. Sharding: Scaling Large Tables Cleanly'
date: '2026-12-30'
parent: null
order: 8
author: 'Rafiul Refat'
category: 'databases'
section: 'Databases'
tags: ['databases', 'partitioning', 'sharding', 'postgresql', 'scalability']
---

Understand database partitioning vs. sharding, how PostgreSQL declarative range partitioning speeds up queries and instant data retention drops, and when horizontal sharding is truly needed.

## Partitioning vs. Sharding: Stop Mixing Them Up

Both techniques split a giant logical table into smaller pieces, but they operate at very different scales of complexity:

| Dimension | Table Partitioning (Single Server) | Horizontal Sharding (Multiple Servers) |
| --- | --- | --- |
| **Where Data Lives** | Multiple child tables inside **one** database instance | Distributed across **multiple** independent database servers |
| **Cross-Partition Joins & ACID** | Fully supported natively by PostgreSQL | Expensive or impossible across shards (requires 2PC or app-level joins) |
| **Main Benefit** | Smaller hot indexes, partition pruning, instant `DROP TABLE` archival | Scales **write throughput** and storage beyond one machine's CPU/NVMe ceiling |
| **Operational Complexity** | Low (built into PostgreSQL) | High (shard routing, rebalancing, cross-shard backups & migrations) |

**Rule of thumb**: Always exhaust **indexing, query tuning, connection pooling, vertical scaling, read replicas, and single-server partitioning** long before introducing multi-server sharding.

## PostgreSQL Declarative Partitioning in Practice

Suppose an `audit_events` table grows by 20 million rows per month. Deleting rows older than 90 days with `DELETE FROM audit_events WHERE created_at < ...` generates massive WAL volume, table bloat, and autovacuum storms.

With **monthly Range Partitioning**, dropping 90-day-old data is an instant metadata operation (`DROP TABLE`):

```sql
CREATE TABLE audit_events (
  id BIGINT GENERATED ALWAYS AS IDENTITY,
  organization_id BIGINT NOT NULL,
  action TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL,
  PRIMARY KEY (id, created_at)
) PARTITION BY RANGE (created_at);

CREATE TABLE audit_events_2026_11
  PARTITION OF audit_events
  FOR VALUES FROM ('2026-11-01') TO ('2026-12-01');

CREATE TABLE audit_events_2026_12
  PARTITION OF audit_events
  FOR VALUES FROM ('2026-12-01') TO ('2027-01-01');

CREATE INDEX idx_audit_events_org_time
ON audit_events (organization_id, created_at DESC);
```

### Why Queries Fly with Partition Pruning

When your query includes `WHERE created_at >= '2026-12-15'`, PostgreSQL automatically skips every older monthly partition (**partition pruning**) and searches only the small hot December B-Tree index—keeping active working-set indexes comfortably inside RAM.

## Choosing a Partition or Shard Key

Picking the wrong shard key is painful to undo. Evaluate every candidate key against three criteria:

1. **Query alignment**: Does almost every frequent query filter by this key (e.g., `tenant_id` in B2B SaaS or `created_at` in event logs)? Queries missing the shard key trigger expensive **scatter-gather** fan-out across every shard.
2. **Even distribution (No Hot Shards)**: Partitioning by `country` puts 60% of traffic on one US shard while others sit idle. Hash-based sharding on `tenant_id` or `user_id` spreads load evenly—though massive enterprise tenants may still need dedicated isolated shards ("celebrity problem").
3. **Immutability**: Never shard on a mutable attribute (like `plan_tier` or `email`) that forces moving rows between servers whenever a user edits their profile.

## Common Partitioning Pitfalls

- **Too many tiny partitions**: Creating 5,000 daily partitions slows down PostgreSQL's query planner. Keep partition counts reasonable (tens to a few hundred, such as monthly partitions).
- **Forgetting to pre-create future partitions**: Automate monthly partition creation with `pg_partman` or a scheduled cron job so writes on the 1st of the month never fail with *"no partition found for row"*.
- **Unique constraints must include the partition key**: PostgreSQL requires every `PRIMARY KEY` and `UNIQUE` constraint on a partitioned table to include the partition key column (`created_at`).
