---
title: 'Passkeys and WebAuthn: Phishing-Resistant Authentication Explained'
date: '2026-12-17'
parent: null
order: 6
author: 'Rafiul Refat'
category: 'security'
section: 'Security'
tags: ['security', 'passkeys', 'webauthn', 'authentication', 'fido2', 'web-security']
---

Understand how Passkeys and WebAuthn (FIDO2) work using public-key cryptography, origin binding, and biometric user verification to eliminate password reuse and phishing attacks.

## Why Passwords and SMS 2FA Still Fail

Passwords are leaked in breaches, reused across sites, and trivially stolen by lookalike phishing pages (`devscr1pts.app`). Even SMS and 6-digit TOTP authenticator codes can be captured in real time by adversary-in-the-middle (AiTM) phishing proxies.

**Passkeys** (built on the W3C **WebAuthn** and **FIDO2** standards) replace shared secrets with **domain-bound public-key cryptography** synced across a user's devices via iCloud Keychain, Google Password Manager, or 1Password—or stored on hardware security keys like YubiKeys.

## Passkeys vs. Passwords & Traditional MFA

| Dimension | Password + SMS/TOTP | Passkeys (WebAuthn) |
| --- | --- | --- |
| **Secret Stored on Server** | Password hash (+ TOTP seed) | **Public key only** (useless to attackers if DB leaks) |
| **Phishing Resistance** | Vulnerable to lookalike proxy sites | **Origin-bound by the browser**—refuses to sign for wrong domain |
| **Sign-In Friction** | Type password + find 6-digit code | Single Face ID, Touch ID, or device PIN tap |
| **Password Reuse Risk** | High | Impossible (unique key pair generated per site) |

## How WebAuthn Registration and Sign-In Work

### 1. Registration (Creating a Passkey)

1. Server generates a one-time random cryptographic **`challenge`** (at least 16 bytes), stores it in the user's short-lived session (expires in 2–5 minutes), and returns creation options (`rp.id`, `user.id`, `challenge`).
2. Browser calls `navigator.credentials.create({ publicKey })`.
3. User's device unlocks with Face ID / Touch ID / PIN, generates a brand-new **private/public key pair** scoped exclusively to `rp.id` (e.g., `devscripts.vercel.app`), keeps the private key securely inside hardware/keychain, and returns the public key + signed attestation.
4. Server verifies the `challenge` and `origin`, then saves `{ credentialId, publicKey, counter, transports }` in the database.

### 2. Authentication (Signing In)

1. Server generates a fresh single-use **`challenge`**.
2. Browser calls `navigator.credentials.get({ publicKey })`—optionally using **Conditional UI (`mediation: "conditional"`)** so passkeys appear right inside the username input's native autofill dropdown.
3. Device verifies the user and signs the `challenge` + exact browser `origin` with its private key.
4. Server checks the signature against the stored public key, validates `origin` and `rpId`, invalidates the used `challenge` (preventing replay attacks), and creates the session cookie.

```ts
// Progressive client-side sign-in trigger with Conditional UI autofill support
export async function startConditionalPasskeyLogin(
  options: PublicKeyCredentialRequestOptions
) {
  if (
    typeof PublicKeyCredential === "undefined" ||
    !(await PublicKeyCredential.isConditionalMediationAvailable?.())
  ) {
    return null;
  }

  return navigator.credentials.get({
    publicKey: options,
    mediation: "conditional",
  });
}
```

And pair your login input with `autocomplete="username webauthn"` so browsers surface saved passkeys seamlessly without jarring popup prompts on page load.

## Critical Security & UX Best Practices

- **Use a vetted server library**: Never hand-roll CBOR/COSE signature parsing; use battle-tested libraries such as `@simplewebauthn/server` (Node.js/TypeScript), `go-webauthn/webauthn` (Go), or `py_webauthn` (Python).
- **Always enforce single-use challenges**: Delete or mark each challenge consumed immediately upon verification so an intercepted assertion can never be replayed.
- **Keep account recovery thoughtful**: Allow users to register multiple passkeys (laptop + phone + hardware key) and maintain a clear fallback recovery flow (verified email magic link or recovery codes) so losing a device never causes permanent lockout.
- **Let users manage their passkeys**: Display credential names (e.g., *"MacBook Pro — Added Dec 17, 2026"*) and last-used dates in account settings so users can revoke lost devices cleanly.
