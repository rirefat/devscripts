---
title: 'HTTPS, TLS Handshake, and SSL Certificate Management Guide'
date: '2026-12-13'
parent: null
order: 5
author: 'Rafiul Refat'
category: 'security'
section: 'Security'
tags: ['security', 'https', 'tls', 'ssl', 'networking', 'certificates']
---

Understand how HTTPS and TLS 1.3 protect traffic in transit, how certificate chains and ACME auto-renewal work, and how to prevent expired-certificate outages.

## What HTTPS Actually Guarantees

HTTPS is HTTP running inside an encrypted **TLS (Transport Layer Security)** tunnel. It provides three guarantees simultaneously:

1. **Confidentiality**: Routers, public Wi-Fi hotspots, and ISPs cannot read request bodies, cookies, passwords, or responses.
2. **Integrity**: Intermediaries cannot silently inject ads, scripts, or altered payloads into your traffic.
3. **Authentication**: The server cryptographically proves it controls the domain (`devscripts.vercel.app`) via a certificate signed by a trusted Certificate Authority (CA).

## How the TLS 1.3 Handshake Works

Modern **TLS 1.3** cuts connection latency in half compared to TLS 1.2 by completing the handshake in **1 round trip (1-RTT)** and removing weak legacy ciphers:

1. **ClientHello**: Browser sends supported TLS versions, cipher suites, the target hostname via **SNI** (Server Name Indication), and its ephemeral Diffie–Hellman (`ECDHE`) key share.
2. **ServerHello + Certificate + Finished**: Server selects TLS 1.3, replies with its key share, sends its X.509 certificate chain, signs the handshake transcript with its private key, and derives symmetric session keys.
3. **Client Verification + Application Data**: Browser verifies the certificate chain up to a trusted OS/browser root CA, checks hostname match and expiration dates, and immediately sends the encrypted HTTP request.

Because TLS 1.3 mandates ephemeral key exchange (**Forward Secrecy**), even if a server's private key is compromised years later, past recorded traffic cannot be decrypted.

## TLS Versions and Best Practices

| Protocol | Status | Production Recommendation |
| --- | --- | --- |
| `SSL 2.0 / 3.0` | Broken | Disable completely |
| `TLS 1.0 / 1.1` | Deprecated | Disable completely (fails PCI-DSS and modern browser checks) |
| `TLS 1.2` | Supported | Enable only with strong `ECDHE` + `AES-GCM` / `ChaCha20` ciphers |
| `TLS 1.3` | Current standard | Prefer as primary protocol (faster 1-RTT handshake, stronger defaults) |

## Automating Certificate Renewal with ACME

Expired TLS certificates remain one of the most preventable production outages on the internet. Manual yearly calendar reminders always fail eventually—**automate issuance and renewal with ACME** (Let's Encrypt, ZeroSSL, or managed platform TLS):

- **Managed platforms** (Vercel, Cloudflare, AWS ACM, Fly.io): Provision and auto-renew certificates automatically with zero maintenance.
- **Self-hosted reverse proxies**: Caddy handles ACME HTTPS automatically out of the box; on Nginx, pair Certbot with a `systemd` renewal timer and reload hook:

```bash
# Inspect live certificate expiry and SAN domains for any host
echo | openssl s_client -servername example.com -connect example.com:443 2>/dev/null \
  | openssl x509 -noout -subject -issuer -dates
```

## Enforce HTTPS Everywhere with HSTS

Redirecting `http://` to `https://` with `301` still leaves the very first plain-HTTP request exposed to downgrade attacks. Adding **HTTP Strict Transport Security (HSTS)** tells browsers to connect exclusively over HTTPS for future visits:

```http
Strict-Transport-Security: max-age=31536000; includeSubDomains; preload
```

Start with a short `max-age=300` while verifying that every subdomain supports HTTPS cleanly, then raise it to `31536000` (1 year).

## Quick Certificate Operations Checklist

- Always serve the **full certificate chain** (leaf + intermediate CA certificates)—missing intermediates break `curl`, Node.js `fetch`, and Android clients even when desktop Chrome masks the error.
- Monitor certificate expiry externally and alert when `< 21 days` remain (giving plenty of warning if an ACME DNS/HTTP challenge breaks).
- Use **mutual TLS (mTLS)** for zero-trust service-to-service communication inside sensitive internal networks.
