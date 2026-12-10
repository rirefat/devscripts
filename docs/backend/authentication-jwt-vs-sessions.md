---
title: 'Authentication in Web Apps: JWT vs. Sessions'
date: '2026-12-10'
parent: null
order: 9
author: 'Rafiul Refat'
category: 'backend'
section: 'Backend'
tags: ["backend", "authentication", "jwt", "sessions", "security"]
---

## Introduction

Almost every web application needs to answer one fundamental question on every request: **"Who is this user?"** The two dominant approaches are **Server-Side Sessions** and **JSON Web Tokens (JWTs)**. Choosing the wrong one—or storing tokens unsafely—leads to security vulnerabilities, awkward logout behavior, or unnecessary complexity.

## How Each Approach Works

### 1. Server-Side Sessions (Stateful)

1. User logs in with credentials.
2. The server generates a random, opaque `sessionId`, saves user session data in a fast store (Redis or PostgreSQL), and sends the `sessionId` back inside an `HttpOnly` cookie.
3. On every subsequent request, the browser automatically includes the cookie, and the server looks up the session in the store.

### 2. JSON Web Tokens — JWT (Stateless)

1. User logs in with credentials.
2. The server signs a self-contained JSON payload (`sub`, `role`, `exp`) with a secret key or private asymmetric key (`RS256` / `ES256`) and returns it to the client.
3. On subsequent requests, any backend service can verify the token's cryptographic signature locally without querying a central session database.

## Head-to-Head Comparison

| Dimension | Server-Side Sessions | JWT (Access + Refresh) |
| --- | --- | --- |
| **Instant Logout / Revocation** | Trivial — delete session row in Redis/DB | Hard for access tokens until they expire; requires short TTL + revocable refresh tokens |
| **Cookie / Header Size** | Tiny (~32-byte opaque ID) | Larger (~250–1,000+ bytes with claims & signature) |
| **Cross-Service / Microservices** | Requires shared session store or auth gateway | Easy local verification with public key (JWKS) |
| **Mobile / Third-Party API Clients** | Needs cookie jar or bearer token mapping | Natural fit with `Authorization: Bearer <token>` |
| **Default Recommendation for Web Apps** | **Best default** for SaaS & monolithic/Next.js apps | Best for federated microservices & mobile APIs |

## Security Rules Every Developer Must Follow

### 1. Never Store Long-Lived Tokens in `localStorage`

Any XSS vulnerability on your page (or a compromised third-party script) can read `localStorage.getItem("token")` and steal credentials silently. For browser apps, prefer **`HttpOnly`, `Secure`, `SameSite=Lax` cookies**:

```javascript
res.cookie("session_id", sessionId, {
  httpOnly: true,  // Invisible to client-side JavaScript (blocks XSS theft)
  secure: true,    // Sent only over HTTPS
  sameSite: "lax", // Protects against most CSRF attacks
  path: "/",
  maxAge: 7 * 24 * 60 * 60 * 1000,
});
```

### 2. If You Use JWTs, Always Pair Short-Lived Access Tokens with Refresh Rotation

- Keep **access tokens short-lived** (5–15 minutes) so a leaked token has a small blast radius.
- Store **refresh tokens** in an `HttpOnly` cookie and **rotate** them on every refresh (invalidating the previous refresh token). If a rotated token is ever reused, revoke the entire token family immediately.
- Never put passwords, secrets, or sensitive PII inside a JWT payload—JWTs are Base64URL-encoded (readable by anyone), **not encrypted**.

### 3. Always Hash Passwords with Modern KDFs

Never use SHA-256 or MD5 for passwords. Use **Argon2id** (preferred) or **scrypt** / **bcrypt** with per-user random salts.

## Conclusion

Start with **server-side sessions in `HttpOnly` cookies** for most standard web applications—they are simpler, smaller, and support instant revocation out of the box. Reach for **short-lived JWTs + rotating refresh tokens** when building distributed microservices, OAuth/OIDC integrations, or native mobile APIs.
