---
title: 'Web Application Security Essentials (OWASP Top Risks)'
date: '2026-12-12'
parent: null
order: 13
author: 'Rafiul Refat'
category: 'backend'
section: 'Backend'
tags: ["security", "owasp", "backend", "web development", "best practices"]
---

## Introduction

Security bugs rarely come from exotic zero-day exploits—they almost always stem from five everyday coding mistakes cataloged in the **OWASP Top 10**: broken access control, injection, XSS, insecure headers, and exposed secrets. Building a few simple defensive habits into your daily workflow prevents nearly all of them.

## The Five Most Critical Web Security Risks

| Vulnerability | What Goes Wrong | Deterministic Defense |
| --- | --- | --- |
| **Broken Access Control (BOLA / IDOR)** | Changing `/api/orders/101` to `/api/orders/102` returns another user's data | Always filter queries by the authenticated user/tenant ID (`WHERE id = $1 AND user_id = $2`) |
| **SQL / Command Injection** | User input alters a SQL query or shell command | Always use parameterized queries/ORMs and never interpolate strings into SQL or `exec()` |
| **Cross-Site Scripting (XSS)** | Malicious HTML/JS executes inside another user's browser | Escape untrusted text by default, sanitize rich HTML, and enforce a strict `Content-Security-Policy` |
| **Path Traversal** | User passes `../../.env` as a file slug to read private files | Validate slugs against strict allowlists (`^[a-zA-Z0-9_-]+$`) and verify resolved path stays inside base dir |
| **SSRF (Server-Side Request Forgery)** | Server fetches a user-supplied URL pointing to internal metadata (`169.254.169.254`) | Allowlist permitted hosts/protocols and block private/loopback IP ranges |

## Practical Code Defenses

### 1. Parameterized Queries (Stop SQL Injection Completely)

```javascript
// Vulnerable — attacker input can alter SQL syntax
const unsafe = `SELECT * FROM users WHERE email = '${req.body.email}'`;

// Safe — database driver binds parameter separately from SQL structure
const result = await db.query(
  "SELECT id, name, email FROM users WHERE email = $1",
  [req.body.email]
);
```

### 2. Safe File Path Resolution (Stop Path Traversal)

```javascript
import path from "node:path";

const BASE_DIR = path.resolve(process.cwd(), "uploads");

export function resolveSafeFilePath(filename) {
  if (!/^[a-zA-Z0-9._-]+$/.test(filename)) {
    throw new Error("Invalid filename");
  }
  const resolved = path.resolve(BASE_DIR, filename);
  if (!resolved.startsWith(BASE_DIR + path.sep)) {
    throw new Error("Path traversal blocked");
  }
  return resolved;
}
```

### 3. Essential HTTP Security Headers

Configure baseline security headers on every response (for example, in `next.config.mjs` or your reverse proxy):

- `X-Content-Type-Options: nosniff` — Stops MIME-sniffing attacks.
- `X-Frame-Options: SAMEORIGIN` (or `Content-Security-Policy: frame-ancestors 'self'`) — Prevents clickjacking.
- `Strict-Transport-Security` (HSTS) — Forces HTTPS connections.
- `Referrer-Policy: strict-origin-when-cross-origin` — Prevents leaking sensitive URL paths to external sites.

## Protecting Secrets and Dependencies

1. **Never commit `.env` files or API keys**: Add `.env*` to `.gitignore`, scan commits with secret scanners, and rotate any accidentally leaked key immediately.
2. **Audit dependencies regularly**: Run `npm audit` and keep frameworks (Next.js, React, Node.js) patched against known CVEs.
3. **Fail closed, not open**: If an auth check throws an error or a permission flag is missing, deny access by default and log the error without exposing stack traces to the client.

## Conclusion

Web security is built on boring, consistent fundamentals: authorize every object lookup, parameterize every query, validate every boundary input, lock down file paths and HTTP headers, and keep secrets strictly server-side.
