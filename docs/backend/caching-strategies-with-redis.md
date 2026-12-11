---
title: 'Backend Caching Strategies with Redis'
date: '2026-12-11'
parent: null
order: 11
author: 'Rafiul Refat'
category: 'backend'
section: 'Backend'
tags: ["backend", "redis", "caching", "performance", "system design"]
---

## Introduction

Databases are built for durability and complex queries, not serving the exact same hot read 20,000 times per second. Adding an in-memory **Redis** cache layer in front of your database can reduce response times from **80 ms down to < 2 ms** while protecting PostgreSQL or MySQL during traffic spikes.

## Core Caching Patterns

| Pattern | How It Works | Best For |
| --- | --- | --- |
| **Cache-Aside (Lazy Loading)** | App checks Redis first; on miss, reads DB and populates Redis with a TTL | General-purpose read-heavy endpoints (most common) |
| **Write-Through** | App writes to both DB and Redis together on every update | Data that must always stay fresh immediately after writes |
| **Stale-While-Revalidate** | Serve slightly stale cached value immediately while refreshing in the background | High-traffic dashboards, catalogs, and feeds |

## Implementing Clean Cache-Aside in Node.js

Always namespace cache keys clearly (`app:v1:user:<id>`) and set an explicit **TTL (Time-To-Live)** so forgotten keys never exhaust memory.

```javascript
export async function getCachedProfile(redis, db, userId) {
  const key = `app:v1:profile:${userId}`;

  const cached = await redis.get(key);
  if (cached) {
    return JSON.parse(cached);
  }

  const profile = await db.users.findUnique({ where: { id: userId } });
  if (!profile) return null;

  // Add slight random jitter (0–30s) so keys don't all expire simultaneously
  const ttlSeconds = 300 + Math.floor(Math.random() * 30);
  await redis.set(key, JSON.stringify(profile), "EX", ttlSeconds);

  return profile;
}
```

## Three Production Pitfalls and How to Prevent Them

### 1. Cache Stampede (Thundering Herd)

When a hot key expires while 500 concurrent requests arrive, all 500 miss the cache and hammer the database at once.
- **Fix**: Add random **TTL jitter**, use **single-flight request coalescing** (or a short Redis lock `SET lock:<key> 1 NX PX 3000`), or refresh popular keys proactively before expiration.

### 2. Cache Penetration (Repeated Lookups for Non-Existent IDs)

Bots requesting `/users/invalid-99999` bypass the cache every time if you only cache found records.
- **Fix**: Cache explicit negative results (`"__NOT_FOUND__"`) with a short TTL (30–60 seconds) or validate ID format at the API boundary first.

### 3. Stale Data After Mutations

When a user updates their profile, delete the old cache entry (`await redis.del(key)`) right after the database transaction commits so the next read pulls fresh data immediately.

## Graceful Degradation: Never Let Redis Take Down Your App

Treat Redis as a **performance accelerator**, not a single point of failure for read endpoints. Wrap cache reads/writes in short timeouts and `try/catch` so if Redis briefly restarts, traffic falls back smoothly to the database rather than returning `500` errors.

## Conclusion

Well-designed Redis caching starts with Cache-Aside, versioned keys, explicit TTLs with jitter, invalidation on writes, and resilient fallback handling—unlocking dramatic latency gains with minimal architectural overhead.
