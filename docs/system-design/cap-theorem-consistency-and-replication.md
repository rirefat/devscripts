---
title: 'CAP Theorem, Database Replication, and Consistency Models'
date: '2026-12-13'
parent: null
order: 5
author: 'Rafiul Refat'
category: 'system design'
section: 'System Design'
tags: ['system-design', 'cap-theorem', 'replication', 'consistency', 'distributed-systems']
---

Demystify the CAP theorem, PACELC trade-offs, leader-follower replication lag, and consistency models like read-your-own-writes for real distributed web applications.

## What the CAP Theorem Really Means

In a distributed data store spanning multiple machines, network cables get cut, switches drop packets, and cloud availability zones experience brief partitions. Because **Partition Tolerance (`P`) is unavoidable** in any real distributed network, the CAP theorem boils down to a single choice *during a network partition*:

- **Consistency (`CP`)**: Reject or block requests rather than risk returning stale or divergent data (e.g., bank balances, seat reservations, leader election via Raft/etcd).
- **Availability (`AP`)**: Keep accepting reads and writes on both sides of the partition and reconcile differences once connectivity heals (e.g., shopping carts, likes, social feeds, DNS).

### Going Beyond CAP with PACELC

Network partitions are rare, yet distributed systems make trade-offs every millisecond during *normal* operation. **PACELC** captures the full picture:

- **If Partition (`P`)**: choose **Availability (`A`)** or **Consistency (`C`)**.
- **Else (`E` — normal operation)**: choose **Latency (`L`)** or **Consistency (`C`)**.

Waiting for synchronous replication across three continents guarantees strong consistency—at the price of +150ms on every write. Asynchronous replication keeps writes fast (`< 5ms`) at the risk of brief replication lag.

## Database Replication Architectures

| Topology | How Writes Work | Strengths | Primary Challenge |
| --- | --- | --- | --- |
| **Single-Leader (Primary + Replicas)** | All writes go to 1 primary; replicas stream changes asynchronously or synchronously | Simple conflict-free writes; scales read-heavy workloads cleanly | Replication lag on reads; failover complexity if primary dies |
| **Multi-Leader** | Multiple regions accept writes locally and sync asynchronously | Low write latency for globally distributed users | Write conflicts when two regions edit the same record |
| **Leaderless (Quorum: `W + R > N`)** | Clients read/write directly to multiple replica nodes (Cassandra, Dynamo) | High write availability with no single leader bottleneck | Sloppy quorums, read repair, anti-entropy overhead |

## Practical Consistency Models Developers Actually Use

"Strong" vs. "Eventual" consistency is too coarse for real product UX. Most web applications rely on targeted session guarantees:

1. **Read-Your-Own-Writes**: After a user updates their profile avatar and refreshes the page, they must immediately see their new avatar—even if other users see it 500ms later.
2. **Monotonic Reads**: Once a user sees comment #5, a subsequent refresh should never route to a lagging replica that only knows up to comment #3 (making time appear to go backward).
3. **Strong (Linearizable) Consistency**: Every read reflects the most recent completed write globally—mandatory for financial ledgers, unique username claims, and inventory locks.

## Handling Read-Replica Lag in Application Code

When you add PostgreSQL read replicas to scale read traffic, a user who creates a record and immediately gets redirected to its detail page might hit a replica 40ms behind the primary and see a `404 Not Found`.

### Three Simple Ways to Solve Replication Lag

- **Route critical post-write reads to the primary**: After a mutation, read from the primary for the next 2–5 seconds (tracked via a short-lived cookie or session timestamp).
- **Stick users to a single replica** for monotonic reads so they never jump from a caught-up replica to a lagging one.
- **Pass write-LSN / version tokens**: On Postgres, record the primary's Write-Ahead Log position (`pg_current_wal_lsn()`) and either read from a replica that has replayed past that LSN or fall back to the primary.

```ts
export function selectDatabasePool(options: {
  isMutation: boolean;
  lastWriteAtMs?: number;
  nowMs?: number;
}): "primary" | "replica" {
  if (options.isMutation) return "primary";
  const now = options.nowMs ?? Date.now();
  // Read-your-own-writes window: route to primary for 3 seconds after a write
  if (options.lastWriteAtMs && now - options.lastWriteAtMs < 3000) {
    return "primary";
  }
  return "replica";
}
```

## Key Takeaways

- Choose consistency per **feature**, not blindly for your entire system: payments require strong consistency, while view counts and feeds thrive on eventual consistency.
- Always design for **read-your-own-writes** whenever you introduce read replicas so users never see confusing "missing" updates right after saving.
