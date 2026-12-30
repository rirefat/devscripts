---
title: 'API Rate Limiting, Bot Defense, and DDoS Mitigation Essentials'
date: '2026-12-30'
parent: null
order: 7
author: 'Rafiul Refat'
category: 'security'
section: 'Security'
tags: ['security', 'rate-limiting', 'ddos', 'waf', 'api-security', 'redis']
---

Protect web applications and APIs from credential stuffing, scraping, and DDoS floods using layered edge WAF rules, Redis atomic rate limiters, and cost-based endpoint quotas.

## Defense in Depth: Where Attacks Should Be Stopped

No single defense stops every kind of abuse. Volumetric network floods must be absorbed before they ever touch your application servers, whereas authenticated API abuse requires application-level identity awareness:

| Layer | Threat Stopped | Tools & Controls |
| --- | --- | --- |
| **Network / L3–L4 Edge** | SYN floods, UDP amplification | Anycast CDN / DDoS mitigation (Cloudflare, AWS Shield, Fastly) |
| **HTTP / L7 WAF** | Known exploit signatures, bad bots, giant payloads | WAF managed rules, body-size caps (`client_max_body_size`), geo/ASN rules |
| **API Gateway / App Layer** | Credential stuffing, scraping, noisy tenants, expensive AI/PDF abuse | Per-IP, per-user, and per-tenant Redis rate limiters + cost budgets |

## Choosing the Right Rate-Limit Key

Rate limiting solely by IP address fails in two opposite ways:

- **Too strict for legitimate users**: Thousands of office workers or university students share one NAT IP address—blocking that IP locks out everyone behind it.
- **Too loose for attackers**: Distributed botnets rotate across tens of thousands of residential proxy IPs to brute-force a single victim's login account.

Combine **multi-dimensional keys** tailored to each endpoint:

- **Login & password reset**: Limit by **both** `ip` (e.g., 20/15m) **and** normalized `email` (e.g., 5/15m) with progressive delays.
- **Authenticated API endpoints**: Limit primarily by `userId` or `apiKeyId` (with a higher fallback IP cap).
- **Expensive compute / AI endpoints**: Rate-limit by **weighted cost units** (tokens or credits per minute) rather than raw request counts.

## Atomic Redis Sliding-Window Rate Limiter

Running `GET` then `INCR` in separate round trips creates a race condition under burst traffic. Execute the increment and expiration atomically inside a single Redis Lua script (or `MULTI` / pipeline):

```ts
// Atomic fixed-window counter in Redis (single round trip, race-free)
const RATE_LIMIT_LUA = `
local current = redis.call("INCR", KEYS[1])
if current == 1 then
  redis.call("EXPIRE", KEYS[1], ARGV[1])
end
local ttl = redis.call("TTL", KEYS[1])
return { current, ttl }
`;

export async function checkRateLimit(
  redis: { eval: (script: string, numKeys: number, ...args: string[]) => Promise<[number, number]> },
  key: string,
  limit: number,
  windowSeconds: number
) {
  const [count, retryAfterSec] = await redis.eval(
    RATE_LIMIT_LUA,
    1,
    `rl:${key}`,
    String(windowSeconds)
  );

  return {
    allowed: count <= limit,
    remaining: Math.max(0, limit - count),
    retryAfterSec: Math.max(1, retryAfterSec),
  };
}
```

### Fail-Open vs. Fail-Closed When Redis Has an Outage

Decide explicitly how your middleware behaves if Redis is briefly unreachable:

- **Fail-open** for general read/browsing endpoints (log an alert and allow traffic with an in-memory fallback limiter so a cache hiccup doesn't cause a total outage).
- **Fail-closed** for sensitive money-transfer, SMS OTP sending, or expensive paid-AI endpoints where unthrottled abuse could cause immediate financial loss.

## Hardening High-Risk Endpoints Against Bots

1. **Always enforce strict request body limits and timeouts** at the reverse proxy so slowloris and 500 MB JSON bomb requests are dropped immediately.
2. **Protect public forms (signup, contact, OTP)** with invisible risk signals, honeypot traps, and adaptive challenges only on suspicious traffic—preserving smooth UX for real humans.
3. **Never leak account existence in login/reset responses**: Return identical generic messages (`"If that email exists, we sent a reset link"`) and consistent response timings.
4. **Return clear `429 Too Many Requests` headers** (`Retry-After`, `RateLimit-Limit`, `RateLimit-Remaining`, `RateLimit-Reset`) so legitimate SDK clients back off cleanly.
