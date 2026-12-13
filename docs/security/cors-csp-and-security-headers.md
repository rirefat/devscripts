---
title: 'CORS, CSP, and HTTP Security Headers Explained'
date: '2026-12-14'
parent: null
order: 1
author: 'Rafiul Refat'
category: 'security'
section: 'Security'
tags: ['security', 'cors', 'csp', 'http-headers', 'web-security']
---

Modern browsers come with powerful built-in security defenses—but many of them are **opt-in via HTTP response headers**. Misconfiguring CORS can expose private user data to malicious websites, while properly configured headers like Content Security Policy (CSP) and HSTS dramatically shrink the blast radius of XSS and man-in-the-middle attacks.

## Understanding CORS (Cross-Origin Resource Sharing)

By default, the browser's **Same-Origin Policy** prevents JavaScript running on `https://evil.example` from reading responses fetched from `https://api.yourapp.com`. CORS is the mechanism servers use to explicitly allow trusted origins.

### Safe vs. Dangerous CORS Configuration

- **Never reflect an arbitrary `Origin` header** alongside `Access-Control-Allow-Credentials: true`—that lets any website on the internet make authenticated requests as your logged-in users and read the responses.
- **Allowlist exact trusted origins** and include `Vary: Origin` so CDNs do not cache one origin's CORS header for another.

```ts
const ALLOWED_ORIGINS = new Set([
  "https://devscripts.vercel.app",
  "https://staging.devscripts.vercel.app",
]);

export function applyCorsHeaders(reqOrigin: string | null, headers: Headers) {
  if (reqOrigin && ALLOWED_ORIGINS.has(reqOrigin)) {
    headers.set("Access-Control-Allow-Origin", reqOrigin);
    headers.set("Access-Control-Allow-Credentials", "true");
    headers.set("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS");
    headers.set("Access-Control-Allow-Headers", "Content-Type, Authorization");
    headers.set("Vary", "Origin");
  }
}
```

Remember: CORS is enforced by **browsers**, not by `curl` or backend scripts. Never treat CORS as a substitute for real server-side authentication and authorization.

## Essential HTTP Security Headers

| Header | Recommended Value | Threat Mitigated |
| --- | --- | --- |
| `Strict-Transport-Security` | `max-age=63072000; includeSubDomains; preload` | Protocol downgrade & cookie hijacking over HTTP |
| `X-Content-Type-Options` | `nosniff` | MIME-sniffing attacks treating uploaded files as executable scripts |
| `X-Frame-Options` | `DENY` or `SAMEORIGIN` | Clickjacking via hidden third-party `<iframe>` embeds |
| `Referrer-Policy` | `strict-origin-when-cross-origin` | Leaking sensitive URL query paths to external domains |
| `Permissions-Policy` | `camera=(), microphone=(), geolocation=()` | Unauthorized access to browser hardware APIs |

## Content Security Policy (CSP)

A **Content Security Policy** tells the browser exactly which origins are allowed to load scripts, styles, images, fonts, and `fetch()` requests. Even if an attacker manages to inject a `<script>` tag into your HTML, a strong CSP blocks it from executing.

```http
Content-Security-Policy:
  default-src 'self';
  script-src 'self' 'nonce-rAnd0mN0nce';
  style-src 'self' 'unsafe-inline';
  img-src 'self' data: https:;
  connect-src 'self' https://api.yourapp.com;
  frame-ancestors 'none';
  base-uri 'self';
  object-src 'none';
```

### Rolling Out CSP Without Breaking Production

1. Start with `Content-Security-Policy-Report-Only` so the browser logs violations without blocking legitimate assets.
2. Review violation reports to uncover third-party analytics, fonts, or payment embeds you forgot to allowlist.
3. Switch to enforcing `Content-Security-Policy` once reports are clean, and avoid `'unsafe-inline'` or `'unsafe-eval'` in `script-src` wherever possible.

## Cookie Security Flags

For session and auth cookies, always set all three attributes together:

- `HttpOnly`: Prevents JavaScript (`document.cookie`) from reading the token during an XSS incident.
- `Secure`: Transmits the cookie exclusively over encrypted HTTPS connections.
- `SameSite=Lax` (or `Strict`): Defends against Cross-Site Request Forgery (CSRF) on cross-origin requests.
