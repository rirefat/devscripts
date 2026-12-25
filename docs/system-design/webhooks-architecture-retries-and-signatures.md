---
title: 'Designing Reliable Webhooks: HMAC Signatures, Retries, and Idempotency'
date: '2026-12-25'
parent: null
order: 7
author: 'Rafiul Refat'
category: 'system design'
section: 'System Design'
tags: ['system-design', 'webhooks', 'security', 'hmac', 'idempotency', 'architecture']
---

Build and consume production-grade webhooks safely with HMAC-SHA256 signature verification, replay attack protection, exponential retry schedules, and idempotent event handling.

## Why Webhooks Fail Differently Than Normal APIs

In a normal REST API, the client pulls data on demand. With **webhooks**, your server pushes HTTP `POST` events (`invoice.paid`, `deployment.failed`) to external URLs controlled by customers—urls that may be slow, temporarily offline, misconfigured, or behind strict firewalls. Designing reliable webhooks requires thinking like both a resilient **sender** and a defensive **receiver**.

## Securing Webhooks with HMAC-SHA256 & Timestamps

Because a webhook endpoint must be publicly reachable over HTTPS, anyone on the internet could forge fake `invoice.paid` events unless every payload is cryptographically signed.

### Sender Signing & Receiver Verification

Include a timestamp (`t`) alongside the signature (`v1`) computed over `${timestamp}.${rawBody}` using a shared per-endpoint secret:

```ts
import crypto from "node:crypto";

const MAX_TOLERANCE_SECONDS = 300; // 5-minute replay window

export function signWebhookPayload(
  rawBody: string,
  secret: string,
  timestampSec = Math.floor(Date.now() / 1000)
): string {
  const signature = crypto
    .createHmac("sha256", secret)
    .update(`${timestampSec}.${rawBody}`)
    .digest("hex");
  return `t=${timestampSec},v1=${signature}`;
}

export function verifyWebhookSignature(
  rawBody: string,
  header: string | null,
  secret: string,
  nowSec = Math.floor(Date.now() / 1000)
): boolean {
  if (!header) return false;
  const parts = Object.fromEntries(header.split(",").map((p) => p.split("=")));
  const timestamp = Number(parts.t);
  const receivedSig = parts.v1;

  if (!Number.isFinite(timestamp) || !receivedSig) return false;
  // Reject stale payloads to block replay attacks
  if (Math.abs(nowSec - timestamp) > MAX_TOLERANCE_SECONDS) return false;

  const expectedSig = crypto
    .createHmac("sha256", secret)
    .update(`${timestamp}.${rawBody}`)
    .digest("hex");

  const expectedBuf = Buffer.from(expectedSig, "hex");
  const receivedBuf = Buffer.from(receivedSig, "hex");
  if (expectedBuf.length !== receivedBuf.length) return false;

  return crypto.timingSafeEqual(expectedBuf, receivedBuf);
}
```

**Critical detail**: Always verify the signature against the **exact raw request bytes** (`await req.text()`), never against `JSON.stringify(parsedBody)`—whitespace or key reordering breaks the HMAC digest.

## Designing the Webhook Sender Pipeline

| Concern | Production Best Practice |
| --- | --- |
| **Delivery Coupling** | Never call customer webhook URLs inline during an API request—enqueue deliveries via a **Transactional Outbox + background worker** |
| **Strict Timeouts** | Enforce a short delivery timeout (e.g., `5–10s`) so one slow customer endpoint never starves your worker fleet |
| **Retry Schedule** | Retry `5xx` and timeouts with exponential backoff + jitter (e.g., `1m`, `5m`, `30m`, `2h`, `6h`, `24h`) |
| **Circuit Breaker / Auto-Disable** | Pause an endpoint automatically after consecutive days of failures and email the customer |
| **SSRF Protection** | Block private/internal IP ranges (`127.0.0.0/8`, `10.0.0.0/8`, `169.254.169.254`) after DNS resolution so attackers cannot probe internal cloud metadata |

## Designing the Webhook Receiver Endpoint

When *consuming* webhooks from Stripe, GitHub, or any partner:

1. **Verify the HMAC signature first** before parsing or touching your database.
2. **Respond `200 OK` fast (`< 2s`)**: Persist the verified event into a database table or queue and process heavy work (sending emails, generating PDFs, syncing CRMs) asynchronously so the sender does not time out and retry endlessly.
3. **Deduplicate using the sender's `event.id`**: Store processed event IDs with a `UNIQUE` constraint so duplicate deliveries become harmless no-ops.
4. **Handle out-of-order events**: Network retries can deliver `subscription.updated` *before* `subscription.created`—compare event timestamps or version numbers before overwriting current state, or fetch the latest authoritative resource from the provider's API when needed.

## Supporting Zero-Downtime Secret Rotation

When rotating a webhook signing secret, allow **two active secrets** during a 24-hour overlap window: the sender signs with both (sending multiple `v1=` signatures) or the receiver accepts either `currentSecret` or `previousSecret` until rotation completes.
