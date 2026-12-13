---
title: 'Preventing XSS, CSRF, and SQL Injection in Modern Web Apps'
date: '2026-12-13'
parent: null
order: 4
author: 'Rafiul Refat'
category: 'security'
section: 'Security'
tags: ['security', 'xss', 'csrf', 'sql-injection', 'owasp', 'web-security']
---

Protect your web applications against the three most dangerous injection and browser vulnerabilities—XSS, CSRF, and SQL Injection—with clear, practical code defenses.

## The Big Three Web Vulnerabilities at a Glance

| Attack | Where It Executes | How Attackers Exploit It | Primary Defense |
| --- | --- | --- | --- |
| **SQL Injection (SQLi)** | Your Database | Untrusted input alters SQL query structure | Parameterized queries / prepared statements |
| **Cross-Site Scripting (XSS)** | Victim's Browser | Untrusted HTML/JS runs inside your site's origin | Auto-escaping, strict HTML sanitization, CSP |
| **Cross-Site Request Forgery (CSRF)** | Victim's Browser → Your Server | Malicious site triggers state-changing request using victim's cookies | `SameSite` cookies, anti-CSRF tokens, `Origin` checks |

## 1. Preventing SQL Injection (SQLi)

SQL injection happens whenever user input is concatenated directly into a SQL string. An attacker passes `' OR '1'='1` and bypasses authentication or dumps entire tables.

```ts
// VULNERABLE: never interpolate user input into SQL
const unsafe = `SELECT * FROM users WHERE email = '${email}'`;

// SAFE: parameterized query keeps SQL code and user data strictly separate
const result = await db.query(
  "SELECT id, email, role FROM users WHERE email = $1",
  [email]
);
```

**Watch out for dynamic identifiers (`ORDER BY` / table names)**: Parameter placeholders (`$1`) work only for *values*, not column names. Whenever a user chooses a sort column, validate it against a strict hardcoded allowlist (`const SORT_MAP = { newest: "created_at DESC", price: "price_cents ASC" }`).

## 2. Preventing Cross-Site Scripting (XSS)

XSS lets an attacker run arbitrary JavaScript inside a victim's browser session—reading private DOM data, performing actions as the user, or stealing non-`HttpOnly` tokens.

### Core XSS Defenses

1. **Rely on framework escaping**: React/JSX escapes text interpolations (`<p>{userComment}</p>`) automatically—never bypass it with `dangerouslySetInnerHTML` or `innerHTML` on untrusted strings.
2. **Sanitize rich HTML strictly**: If you must render user-authored Markdown or rich HTML, sanitize the output with a battle-tested HTML sanitizer (such as DOMPurify or the native browser Sanitizer API) before inserting it into the DOM.
3. **Validate user-supplied URLs**: Always check that links rendered in `<a href={url}>` start with `https://`, `http://`, or `mailto:`—blocking `javascript:alert(1)` payloads.
4. **Add Defense-in-Depth**: Deploy a strict **Content Security Policy (CSP)** without `'unsafe-inline'` scripts and store session cookies with `HttpOnly`.

```ts
export function toSafeHttpUrl(rawUrl: string): string | null {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}
```

## 3. Preventing Cross-Site Request Forgery (CSRF)

In a CSRF attack, a user is logged into `https://bank.example` (holding a session cookie). When they visit `https://evil.example`, a hidden HTML `<form>` automatically submits `POST https://bank.example/transfer`—and the browser attaches the session cookie automatically.

### Layered CSRF Defenses

1. **Never mutate state on `GET` requests**: Keep `GET` and `HEAD` strictly read-only.
2. **Set `SameSite=Lax` (or `Strict`) on session cookies**: Modern browsers block cross-site `POST` requests from sending `SameSite=Lax` cookies.
3. **Verify `Origin` / `Sec-Fetch-Site` headers on mutating endpoints**: Reject `POST`/`PUT`/`DELETE` requests where `Sec-Fetch-Site: cross-site` or where `Origin` does not match your app's exact origin.
4. **Use Anti-CSRF synchronizer tokens** for traditional server-rendered forms, or custom headers (`X-Requested-With`) alongside strict CORS for JSON APIs.

## Security Mindset Summary

Treat **every external input**—URL params, HTTP headers, cookies, uploaded filenames, webhook bodies, and LLM outputs—as untrusted until validated, parameterized, and encoded for the exact context where it is used.
