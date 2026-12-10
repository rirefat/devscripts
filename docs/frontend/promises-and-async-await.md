---
title: 'JavaScript Promises and Async/Await Explained'
date: '2026-12-10'
parent: 'javascript'
order: 6
author: 'Rafiul Refat'
category: 'frontend'
tags: ["javascript", "promises", "async await", "asynchronous programming"]
---

## Introduction

Modern JavaScript applications spend most of their time waiting—fetching JSON from APIs, querying databases, reading files, or waiting on timers. **Promises** and **`async`/`await`** make asynchronous code linear, readable, and far easier to debug than deeply nested callbacks.

## What Is a Promise?

A **Promise** is an object representing the eventual completion (or failure) of an asynchronous operation. Every Promise moves through one of three states:

- **`pending`**: Still running; neither succeeded nor failed yet.
- **`fulfilled`**: Completed successfully with a value.
- **`rejected`**: Failed with an error reason.

Once a Promise settles (`fulfilled` or `rejected`), its result is immutable—it can never change again.

## Writing Clean Code with `async` / `await`

`async`/`await` is syntactic sugar built directly on top of Promises. An `async` function always returns a Promise, and `await` pauses execution inside that function until the awaited Promise settles.

```javascript
export async function fetchUserProfile(userId) {
  const response = await fetch(`/api/users/${encodeURIComponent(userId)}`);
  if (!response.ok) {
    throw new Error(`Failed to load user (${response.status})`);
  }
  return response.json();
}
```

> Always check `response.ok` with `fetch()`! HTTP error statuses like `404` or `500` do **not** cause `fetch()` to reject—only network failures or aborted requests reject.

## Avoiding Sequential Waterfalls with Promise Combinators

One of the most common performance bugs with `async`/`await` is awaiting independent requests one after another:

```javascript
// Slow — runs sequentially (e.g., 300ms + 300ms = 600ms)
const profile = await fetchUserProfile(id);
const notifications = await fetchNotifications(id);

// Fast — runs concurrently (~300ms total)
const [profile, notifications] = await Promise.all([
  fetchUserProfile(id),
  fetchNotifications(id),
]);
```

### Choosing the Right Combinator

| Method | Resolves When | Rejects When | Best Use Case |
| --- | --- | --- | --- |
| `Promise.all(list)` | **All** succeed | **Any one** fails | Fetching required page data in parallel |
| `Promise.allSettled(list)` | **All** settle (pass or fail) | Never | Independent widgets or batch jobs where partial success is fine |
| `Promise.race(list)` | **First** settles (pass or fail) | First to settle rejects | Adding request timeouts |
| `Promise.any(list)` | **First** succeeds | **All** fail (`AggregateError`) | Fetching from redundant mirror endpoints |

## Adding Timeouts Safely with `AbortSignal.timeout()`

Never let a hung network call block your app indefinitely. Modern Node.js and browsers include `AbortSignal.timeout()` out of the box:

```javascript
export async function fetchWithTimeout(url, timeoutMs = 5000) {
  const response = await fetch(url, {
    signal: AbortSignal.timeout(timeoutMs),
  });
  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`);
  }
  return response.json();
}
```

## Common Pitfalls to Avoid

1. **Using `async` inside `Array.prototype.forEach()`**: `forEach` ignores returned Promises and does not wait for iterations to finish. Use `for...of` for sequential work or `Promise.all(items.map(...))` for parallel work.
2. **Swallowing errors silently**: Avoid empty `catch {}` blocks; log context or rethrow meaningful domain errors.
3. **Forgetting `return await` inside `try/catch`**: Without `await`, a rejected Promise escapes the `try` block uncaught by its local `catch`.

## Conclusion

Mastering Promises, `async`/`await`, parallel combinators (`Promise.all`, `Promise.allSettled`), and `AbortSignal.timeout()` eliminates waterfalls, prevents hanging requests, and keeps asynchronous JavaScript clean and resilient.
