---
title: 'Secrets Management and API Security Hardening'
date: '2026-12-14'
parent: null
order: 2
author: 'Rafiul Refat'
category: 'security'
section: 'Security'
tags: ['security', 'secrets', 'api-security', 'validation', 'supply-chain']
---

Most real-world security breaches do not come from exotic zero-day exploits—they come from leaked API keys committed to Git, missing authorization checks on an endpoint, unvalidated payloads, or compromised third-party packages. Hardening your secrets workflow and API boundaries closes the vast majority of practical attack paths.

## Secrets Management Best Practices

### Never Commit Secrets to Source Control

Once a credential hits a Git commit—even if you delete it in a later commit—it lives permanently in Git history and automated scanners scrape public repositories within seconds.

- Keep local credentials in `.env.local` and ensure `.env*.local` is listed in `.gitignore`.
- Commit a safe `.env.example` containing placeholder variable names without real values.
- In production, inject secrets through a dedicated secret manager (Vercel Environment Variables, AWS Secrets Manager, HashiCorp Vault, Doppler, or GitHub Actions Secrets).
- If a secret is ever exposed, **rotate and revoke it immediately**—rewriting Git history alone is never sufficient.

### Separating Public vs. Server-Only Variables

In frontend frameworks like Next.js, any variable prefixed with `NEXT_PUBLIC_` is embedded directly into client-side JavaScript bundles shipped to every browser:

```ts
// Safe for client bundles
const siteUrl = process.env.NEXT_PUBLIC_SITE_URL;

// Server-only: NEVER prefix database URLs or private API keys with NEXT_PUBLIC_
const databaseUrl = process.env.DATABASE_URL;
const stripeSecret = process.env.STRIPE_SECRET_KEY;
```

## API Security Hardening Checklist

### 1. Validate Every Input at the Boundary

Never pass raw `req.body` straight into a database update (which causes **Mass Assignment** bugs such as letting a user submit `{ "role": "admin" }`). Validate and strip unknown fields with a schema library like Zod:

```ts
import { z } from "zod";

const updateProfileSchema = z.object({
  displayName: z.string().trim().min(2).max(60),
  bio: z.string().trim().max(240).optional(),
});

// Unknown fields like "role" or "isAdmin" are stripped automatically
const safeData = updateProfileSchema.parse(await request.json());
```

### 2. Enforce Object-Level Authorization (Prevent IDOR)

Checking *"is the user logged in?"* is not enough—always verify *"does this logged-in user own this specific resource?"*:

```sql
-- Always scope mutations and private reads by authenticated user_id / tenant_id
UPDATE invoices
SET status = 'cancelled'
WHERE id = $1 AND organization_id = $2;
```

### 3. Protect Expensive & Sensitive Endpoints

| Endpoint Type | Required Protections |
| --- | --- |
| Login / Password Reset | Strict IP + account rate limiting, constant-time password hashing (`Argon2id` or `bcrypt`), generic error messages |
| Webhooks | Verify cryptographic HMAC signature using constant-time comparison (`crypto.timingSafeEqual`) |
| File Uploads | Enforce max file size, inspect magic bytes (not just file extensions), store outside web root with randomized filenames |
| AI / Paid API Routes | Per-user quotas, input token caps, and strict server-side API key usage |

## Dependency and Supply Chain Hygiene

- Commit lockfiles (`package-lock.json`, `pnpm-lock.yaml`) and install in CI using deterministic installs (`npm ci`).
- Run `npm audit` and enable automated dependency updates (Dependabot or Renovate) to patch known CVEs quickly.
- Prefer well-maintained libraries with minimal transitive dependencies over unmaintained micro-packages.
