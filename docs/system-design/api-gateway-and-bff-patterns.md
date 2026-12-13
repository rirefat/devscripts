---
title: 'API Gateway vs. Backend-for-Frontend (BFF) Patterns Explained'
date: '2026-12-13'
parent: null
order: 3
author: 'Rafiul Refat'
category: 'system design'
section: 'System Design'
tags: ['system-design', 'api-gateway', 'bff', 'architecture', 'microservices']
---

Learn the differences between an API Gateway and a Backend-for-Frontend (BFF), when to combine both patterns, and how to avoid chatty APIs and coupled mobile releases.

## Why Clients Struggle with Direct Service Calls

When a web app, iOS app, and public partner integration all talk directly to six internal services, every client ends up duplicating authentication headers, retry logic, response merging, and pagination formatting. Worse, changing an internal service URL or payload breaks deployed mobile apps that users may not update for months.

**API Gateways** and **Backends-for-Frontend (BFFs)** both sit between clients and downstream services, but they solve fundamentally different problems.

## API Gateway vs. BFF at a Glance

| Dimension | API Gateway | Backend-for-Frontend (BFF) |
| --- | --- | --- |
| **Primary Goal** | Cross-cutting edge infrastructure & traffic control | Client-specific data aggregation & response shaping |
| **Ownership** | Platform / Infrastructure team | Product / Frontend + Mobile team |
| **Instances** | Usually 1 shared edge gateway | 1 dedicated BFF per client experience (Web, Mobile, TV) |
| **Responsibilities** | TLS termination, JWT validation, rate limiting, routing, WAF | Combining multiple APIs, trimming payloads, UI-ready formatting |
| **Examples** | Kong, Envoy, AWS API Gateway, Cloudflare | Next.js Route Handlers/RSC, dedicated Node/Go/GraphQL layer |

## What Belongs in an API Gateway

Keep the API Gateway focused on **protocol-level, domain-agnostic policies**:

- **Authentication verification**: Validate JWT signatures or API keys once at the edge and forward verified identity claims (`X-User-Id`, `X-Tenant-Id`) to internal services.
- **Rate limiting and quotas**: Protect downstream services from abusive bursts per IP, API key, or subscription tier.
- **Request routing & canary splits**: Route `/v1/billing/*` to the billing service or split 5% of traffic to a canary deployment.
- **Observability injection**: Generate and propagate a `X-Request-Id` / `traceparent` header on every incoming request.

**Warning**: Avoid stuffing heavy business logic or complex JSON transformations into gateway plugins—gateways become brittle bottlenecks when they turn into an Enterprise Service Bus (ESB).

## What Belongs in a Backend-for-Frontend (BFF)

Mobile screens need compact, single-round-trip payloads over cellular networks, whereas desktop dashboards often show rich multi-panel tables. A BFF tailors data for one specific client experience:

```ts
// Example Web BFF endpoint aggregating 3 internal services in parallel
export async function getDashboardSummary(userId: string) {
  const [profile, recentOrders, unreadCount] = await Promise.all([
    fetchService(`/internal/users/${userId}`),
    fetchService(`/internal/orders?userId=${userId}&limit=5`),
    fetchService(`/internal/notifications/${userId}/unread-count`),
  ]);

  return {
    greetingName: profile.displayName,
    recentOrders: recentOrders.items.map((order: { id: string; totalCents: number; status: string }) => ({
      id: order.id,
      totalCents: order.totalCents,
      status: order.status,
    })),
    unreadNotifications: unreadCount.total,
  };
}
```

### Key BFF Benefits

1. **Zero over-fetching or under-fetching**: One network round trip from browser/mobile to BFF instead of 5 sequential client requests.
2. **Safer browser authentication**: A Web BFF can store OAuth access/refresh tokens server-side and issue an `HttpOnly`, `Secure`, `SameSite=Lax` session cookie to the browser—keeping raw tokens out of `localStorage`.
3. **Independent release cadence**: The mobile team can evolve its iOS BFF payload without risking regressions in the web dashboard.

## Using Both Together

In mature architectures, the **API Gateway** sits at the outer perimeter handling TLS, WAF, global rate limiting, and routing, while **BFFs** sit right behind it (one for Web, one for Mobile) orchestrating internal domain services. If you only have a single web app and one backend, start simple—a single Next.js server or unified API already acts as your natural BFF without extra hops.
