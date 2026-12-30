---
title: 'CDN Caching, Cache-Control Headers, and Edge Computing Explained'
date: '2026-12-30'
parent: null
order: 8
author: 'Rafiul Refat'
category: 'system design'
section: 'System Design'
tags: ['system-design', 'cdn', 'caching', 'http-headers', 'edge-computing', 'performance']
---

Cut global latency and origin server load by mastering CDN caching, Cache-Control directives like stale-while-revalidate, ETag revalidation, and smart edge computing patterns.

## How a CDN Accelerates Global Traffic

Light travels through fiber at roughly 200 km/ms—meaning a round trip from Tokyo to a Virginia origin server takes at least **150–200ms** before your database even runs a query. A **Content Delivery Network (CDN)** terminates TLS and serves cached responses from hundreds of geographically distributed **Points of Presence (POPs)** right next to your users—often in **10–30ms**.

## Mastering `Cache-Control` Directives

HTTP caching rules live inside a single response header. Understanding six directives unlocks 95% of real-world CDN strategies:

| Resource Type | Recommended `Cache-Control` Header | Why It Works |
| --- | --- | --- |
| **Hashed static assets** (`app.a8f3c.js`, images) | `public, max-age=31536000, immutable` | Cached for 1 year with zero revalidation; filename hash busts cache on deploy |
| **Public HTML / docs / catalog JSON** | `public, max-age=0, s-maxage=300, stale-while-revalidate=86400` | Browser always checks freshness, CDN serves cached copy for 5 min and refreshes silently in background |
| **User-specific / private API data** | `private, no-cache` | Browser may validate with `ETag`, but shared CDNs are **forbidden** from caching it |
| **Highly sensitive secrets / OTPs** | `no-store` | Never stored on disk or shared caches (note: disables browser bfcache—use only for sensitive pages) |

### Key Directive Distinctions

- **`max-age` vs. `s-maxage`**: `s-maxage` overrides `max-age` exclusively for **shared caches** (CDNs and reverse proxies) while keeping browser cache short so CDN purges take effect immediately for users.
- **`stale-while-revalidate` (SWR)**: When a cached response expires, the CDN serves the slightly stale copy **instantly** (`~15ms`) while triggering a single asynchronous origin refresh in the background—eliminating user-facing cache-miss spikes.
- **`no-cache` does NOT mean "don't cache"**: It means *"you may cache this, but always revalidate with the origin (`If-None-Match` / `ETag`) before using it."* If unchanged, the server replies with a tiny `304 Not Modified`.

## Conditional Requests with `ETag`

```ts
import crypto from "node:crypto";

export function createWeakEtag(payload: string): string {
  const hash = crypto.createHash("sha256").update(payload).digest("base64url").slice(0, 16);
  return `W/"${hash}"`;
}
```

When a client sends `If-None-Match: W/"..."` matching the current ETag, return **`304 Not Modified`** with an empty body—saving bandwidth and client JSON parsing.

## Beware of `Vary` and Cache-Key Pollution

A CDN stores cached objects under a **cache key** (typically `scheme + host + path + query string`).

- **Always set `Vary: Accept-Encoding`** (automatic on most CDNs) and `Vary: Origin` when sending origin-specific CORS headers.
- **Never set `Vary: User-Agent` or `Vary: Cookie`** on public cacheable routes—thousands of unique header combinations drop your cache hit ratio close to `0%`.
- **Strip tracking query parameters** (`utm_source`, `fbclid`, `gclid`) from the CDN cache key so `?utm_source=twitter` and `?utm_source=newsletter` share one cached HTML copy.

## What Belongs at the Edge (and What Doesn't)

**Great edge-computing workloads** (Cloudflare Workers, Vercel Edge Middleware, Fastly Compute):

- Geolocation redirects, A/B test bucket assignment, and feature-flag routing
- Bot filtering, WAF rules, and JWT authentication signature checks
- Personalizing tiny HTML fragments or localized headers close to the user

**Poor edge workloads**: Running an edge function in Sydney that makes 6 sequential database round trips back to a single PostgreSQL primary in Virginia—that is **slower** than running the compute right next to the database! Always colocate chatty database queries with your database region, and use the edge for caching and lightweight routing.
