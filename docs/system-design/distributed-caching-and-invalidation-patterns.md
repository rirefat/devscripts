---
title: 'Distributed Caching, Cache Invalidation, and Stampede Prevention'
date: '2026-12-13'
parent: null
order: 4
author: 'Rafiul Refat'
category: 'system design'
section: 'System Design'
tags: ['system-design', 'caching', 'redis', 'performance', 'scalability']
---

Design reliable distributed caching layers with cache-aside, write-through, and versioned keys—and prevent cache stampedes, penetration, and stale data bugs in production.

## Why Caching Is Deceptively Hard

Adding a cache in front of a slow database delivers instant 10x–50x latency gains, which makes it tempting to cache everything. But caches introduce a second copy of state. Without clear invalidation and failure-mode strategies, a cache expiry on a popular homepage key can send 2,000 simultaneous queries straight into your database and bring the entire platform down.

## Core Caching Patterns Compared

| Pattern | How Reads & Writes Flow | Best For | Key Trade-Off |
| --- | --- | --- | --- |
| **Cache-Aside (Lazy Loading)** | App checks cache → on miss, reads DB and populates cache | General read-heavy web APIs | First request after expiry sees a cache miss |
| **Write-Through** | App writes to cache and DB synchronously together | Strong read-after-write freshness | Higher write latency; caches data that may never be read |
| **Write-Behind (Write-Back)** | App writes to cache; background worker flushes to DB asynchronously | High-frequency counters, analytics | Risk of data loss if cache crashes before flush |
| **Refresh-Ahead** | Background job refreshes hot keys *before* TTL expires | Ultra-hot homepage / catalog keys | Needs prediction of which keys stay hot |

## Three Classic Cache Failure Modes (and How to Stop Them)

### 1. Cache Stampede (Thundering Herd)

When a hot key expires under heavy traffic, hundreds of concurrent requests all see a cache miss and hammer the database with identical expensive queries simultaneously.

**Proven defenses:**

- **Request coalescing (Singleflight / distributed lock)**: Only one worker queries the database for a missing key while concurrent callers wait for its result or receive slightly stale data.
- **Stale-While-Revalidate (SWR)**: Store a soft expiry alongside a hard TTL; serve stale data immediately while one background request refreshes the key.
- **TTL Jitter**: Add random variance (`±10%–20%`) to TTLs so thousands of keys populated together do not expire at the exact same second.

```ts
export function withJitter(baseTtlSeconds: number, spread = 0.15): number {
  const delta = Math.floor(baseTtlSeconds * spread);
  const offset = Math.floor(Math.random() * (delta * 2 + 1)) - delta;
  return Math.max(1, baseTtlSeconds + offset);
}
```

### 2. Cache Penetration (Repeated Lookups for Missing Records)

If an attacker or buggy client requests `/users/non-existent-99999` 5,000 times per second, every request misses the cache and hits your database because nothing gets cached for `null`.

**Fixes:**

- Cache explicit sentinel markers (`"__NULL__"`) with a short TTL (30–60 seconds).
- Validate ID formats at the edge (reject malformed UUIDs/integers before touching cache or DB).
- For ultra-large key spaces, place a **Bloom filter** in front of the cache to reject guaranteed-absent keys in microseconds.

### 3. Cache Avalanche

If an entire Redis cluster restarts or a batch of keys shares the same expiration time, total cache hit rate drops to 0% instantly. Mitigate this with **TTL jitter**, **multi-tier caching** (small in-process LRU + shared Redis), and **circuit breakers** protecting the database.

## Pragmatic Cache Invalidation Strategies

1. **TTL-Based Expiry**: Simplest and safest when minor staleness (30s–5m) is acceptable (feeds, search results, public profiles).
2. **Explicit Delete on Write**: After committing a database update, **delete** the cache key (`DEL user:42`) rather than overwriting it, avoiding out-of-order concurrent write races.
3. **Versioned / Namespaced Keys**: Include a version token (`catalog:v14:page:1`) so invalidating an entire collection is a single atomic version bump instead of scanning millions of keys with `KEYS *`.

## Practical Checklist

- Never run `KEYS *` in production Redis—it blocks the single-threaded event loop; use `SCAN` or versioned key prefixes.
- Always set an explicit **TTL** and configure an eviction policy (`allkeys-lru` or `allkeys-lfu`) so Redis never runs out of memory.
- Monitor **cache hit ratio** alongside `p95` DB latency—a cache with a `< 60%` hit rate often adds latency and complexity without helping.
