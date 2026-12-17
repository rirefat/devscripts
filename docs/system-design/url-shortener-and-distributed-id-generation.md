---
title: 'Distributed ID Generation: UUIDv7, Snowflake IDs, and URL Shorteners'
date: '2026-12-17'
parent: null
order: 6
author: 'Rafiul Refat'
category: 'system design'
section: 'System Design'
tags: ['system-design', 'uuidv7', 'snowflake', 'distributed-systems', 'architecture']
---

Learn how distributed ID generators work—comparing auto-increment integers, UUIDv4, UUIDv7, ULID, and Snowflake IDs—and apply them to design a scalable URL shortener.

## Why Auto-Increment IDs Hit Limits at Scale

A single PostgreSQL `BIGINT` sequence works wonderfully for a monolith, but it creates three problems as systems grow:

1. **Enumeration & information leakage**: Exposing `/invoices/1042` lets competitors guess your order volume and encourages scraping `/invoices/1043`.
2. **Multi-shard / multi-region coordination**: If multiple database shards or offline mobile clients need to mint unique IDs independently without talking to one central counter, a single sequence becomes a bottleneck.
3. **Database coupling**: Application code cannot know an entity's ID before executing an `INSERT` round trip.

## Comparing Modern Unique ID Strategies

| Strategy | Size | Time-Ordered? | DB B-Tree Friendly? | Needs Central Coordination? |
| --- | --- | --- | --- | --- |
| **Auto-Increment `BIGINT`** | 64-bit | Yes | Excellent | Yes (single DB sequence) |
| **UUIDv4 (Random)** | 128-bit | No | Poor (causes B-Tree page splits & cache bloat) | No |
| **UUIDv7 / ULID** | 128-bit | Yes (ms precision) | Excellent | No |
| **Snowflake ID** | 64-bit | Yes (ms precision) | Excellent | Minimal (unique worker ID per node) |

### Why UUIDv7 Replaced UUIDv4 for Primary Keys

Because UUIDv4 is purely random, every new row inserts into a random leaf page of your database's B-Tree index—forcing frequent page splits, high write amplification, and poor buffer-pool cache locality. **UUIDv7 (RFC 9562)** places a 48-bit Unix millisecond timestamp in the most significant bits followed by random bits, giving you **globally unique, uncoordinated IDs that still append sequentially** to B-Tree indexes.

## Inside a 64-Bit Snowflake ID

Pioneered by Twitter (X) and used widely in Discord, Instagram, and Sonyflake, a Snowflake ID packs four components into a single sortable 64-bit integer:

```text
 0 | 41-bit timestamp (ms since custom epoch) | 10-bit worker ID | 12-bit per-ms sequence
```

- **41-bit timestamp**: Lasts ~69 years from your chosen custom epoch.
- **10-bit worker ID**: Supports up to 1,024 independent generator nodes (`0–1023`).
- **12-bit sequence**: Generates up to `4,096` unique IDs **per millisecond per worker** (over 4 million IDs/sec per node!).

**Clock skew caveat**: If NTP steps a server's clock backward, wait until the clock catches up to `lastTimestamp` (or fail fast if skew exceeds a few milliseconds) to guarantee zero duplicate IDs.

## Applying ID Generation to a Scalable URL Shortener

A URL shortener (`https://sho.rt/3k9X2a`) maps a short Base62 code (`0-9`, `a-z`, `A-Z`) to a long destination URL.

### Base62 Encoding a Distributed ID

With a 7-character Base62 code (`62^7 ≈ 3.5 trillion` unique URLs), encoding a 64-bit counter or Snowflake-style ID requires zero collision checks:

```ts
const ALPHABET = "0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ";

export function encodeBase62(num: bigint): string {
  if (num === 0n) return ALPHABET[0];
  let value = num;
  let result = "";

  while (value > 0n) {
    result = ALPHABET[Number(value % 62n)] + result;
    value /= 62n;
  }
  return result;
}
```

### Critical URL Shortener Architectural Choices

- **Read-heavy optimization (`100:1` read-to-write ratio)**: Cache `shortCode -> targetUrl` in Redis and at CDN edge POPs for `< 5ms` redirects.
- **`301` vs. `302` redirects**:
  - Use **`301 Moved Permanently`** if you want browsers and CDNs to cache the redirect aggressively (lowest server load, fewer analytics hits).
  - Use **`302 Found`** (or `307`) if you need accurate click analytics or the ability to update/expire destination URLs later.
- **Prevent predictable scraping**: XOR or permute sequential IDs with a secret 64-bit Feistel cipher before Base62 encoding so consecutive URLs look random while remaining 100% collision-free.

## Practical Recommendation

For 95% of web applications, use **`UUIDv7`** as your primary key (or `BIGINT` internally paired with a prefixed public ID like `ord_0193a7...` externally). Reach for custom **Snowflake IDs** only when you strictly need compact 64-bit time-sortable integers across many independent distributed writers.
