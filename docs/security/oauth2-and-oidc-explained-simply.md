---
title: 'OAuth 2.0 and OpenID Connect (OIDC) Explained Simply'
date: '2026-12-13'
parent: null
order: 3
author: 'Rafiul Refat'
category: 'security'
section: 'Security'
tags: ['security', 'oauth2', 'oidc', 'authentication', 'pkce', 'jwt']
---

Understand OAuth 2.0 vs. OpenID Connect (OIDC), how Authorization Code Flow with PKCE works step by step, and how to store tokens safely in modern web apps.

## OAuth 2.0 vs. OpenID Connect: What Is the Difference?

Developers frequently confuse OAuth 2.0 and OIDC, leading to insecure authentication implementations:

| Protocol | Core Purpose | Question It Answers | Primary Token |
| --- | --- | --- | --- |
| **OAuth 2.0** | **Authorization** (delegated access) | *"What APIs and scopes is this app allowed to access?"* | Access Token (+ Refresh Token) |
| **OpenID Connect (OIDC)** | **Authentication** (identity layer on top of OAuth 2.0) | *"Who is this user?"* | ID Token (signed JWT with `sub`, `email`, `name`) |

Think of a hotel keycard: OAuth 2.0 is the keycard that opens Room 402 (access permission) without proving your legal identity, while OIDC is your verified passport confirming who you are.

## Authorization Code Flow with PKCE (The Modern Standard)

The **Authorization Code Flow with PKCE** (*Proof Key for Code Exchange*) is the recommended OAuth 2.0 / OIDC flow for **every** user-facing client—server-rendered web apps, SPAs, and native mobile apps. Legacy flows like the Implicit Flow (`response_type=token`) are deprecated because they leak tokens directly in browser URLs.

### How the Flow Works Step by Step

1. **Generate PKCE pair**: Your app creates a high-entropy random `code_verifier` and computes its SHA-256 hash (`code_challenge`), plus a random `state` token (CSRF defense) and `nonce` (ID token replay defense).
2. **Redirect to Identity Provider (IdP)**: Send the user to Google/GitHub/Auth0 with `response_type=code`, `scope=openid profile email`, `state`, and `code_challenge`.
3. **User signs in & consents**: The IdP redirects back to your `redirect_uri` with a short-lived single-use `code` and the original `state`.
4. **Verify `state` & exchange `code` server-side**: Your backend verifies `state` matches the user's session, then sends `code` + `code_verifier` (+ `client_secret` for confidential servers) to the IdP's `/token` endpoint.
5. **Validate tokens & create session**: Verify the ID Token signature via the provider's JWKS public keys, check `iss`, `aud`, `exp`, and `nonce`, and establish your app's own secure session.

```ts
import crypto from "node:crypto";

export function createPkcePair() {
  const codeVerifier = crypto.randomBytes(32).toString("base64url");
  const codeChallenge = crypto
    .createHash("sha256")
    .update(codeVerifier)
    .digest("base64url");

  return { codeVerifier, codeChallenge };
}
```

## Critical Token Validation & Storage Rules

- **Never skip ID Token verification**: Decoding a JWT with `atob()` does **not** verify it. Always verify the cryptographic signature against the provider's JWKS endpoint and validate `iss` (issuer), `aud` (your client ID), and `exp` (expiration).
- **Never trust `email` as a permanent primary key**: Users can change their email address. Key accounts on the stable `(provider, sub)` pair (`sub` = unique Subject ID).
- **Keep tokens out of `localStorage`**: Any XSS vulnerability can exfiltrate tokens stored in `localStorage`. Prefer a **Backend-for-Frontend (BFF)** session using `HttpOnly`, `Secure`, `SameSite=Lax` cookies, keeping OAuth access/refresh tokens strictly on the server.
- **Rotate refresh tokens**: Enable Refresh Token Rotation so a stolen refresh token is automatically detected and its entire token family is revoked immediately.

## Choosing the Right OAuth 2.0 Grant

- **User login in web or mobile apps**: Authorization Code + PKCE + OIDC (`scope=openid`).
- **Machine-to-machine backend jobs (no human user)**: Client Credentials Grant (`grant_type=client_credentials`).
- **TVs, CLI tools, or IoT devices without keyboards**: Device Authorization Grant (`RFC 8628`).
