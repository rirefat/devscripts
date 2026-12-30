---
title: 'Web Workers and Off-Main-Thread JavaScript for Smooth UIs'
date: '2026-12-30'
parent: null
order: 10
author: 'Rafiul Refat'
category: 'frontend'
section: 'Frontend'
tags: ['frontend', 'javascript', 'web-workers', 'performance', 'inp', 'concurrency']
---

Keep web apps responsive at 60fps by moving heavy JSON parsing, search indexing, CSV exports, and image processing off the main thread using Web Workers and Transferables.

## Why Heavy JavaScript Freezes the Browser UI

By default, JavaScript runs on the browser's **main thread** alongside layout calculation, CSS styling, painting, scrolling, and user input handling. Any synchronous task taking longer than **50 milliseconds** (a "Long Task") blocks clicks, typing, and animations—directly degrading **Interaction to Next Paint (INP)**.

**Web Workers** run JavaScript in a separate background OS thread so heavy computation never stalls user interactions.

## What Web Workers Can and Cannot Access

| Capability | Main Thread | Dedicated Web Worker |
| --- | --- | --- |
| DOM (`document`, `window`) | Yes | **No** (UI updates happen by messaging results back) |
| `fetch()`, `WebSocket`, `IndexedDB`, `Crypto` | Yes | **Yes** |
| `OffscreenCanvas` & `ImageBitmap` | Yes | **Yes** |
| Blocking CPU loops | Freezes page | Runs smoothly in background |

## Creating a Clean Type-Safe Web Worker

Modern bundlers (Vite, Next.js/Webpack 5) support native `new URL("./worker.ts", import.meta.url)` syntax out of the box:

```ts
// search.worker.ts
interface SearchRequest {
  id: number;
  query: string;
  items: Array<{ id: string; title: string; body: string }>;
}

self.addEventListener("message", (event: MessageEvent<SearchRequest>) => {
  const { id, query, items } = event.data;
  const q = query.trim().toLowerCase();

  const matches = items
    .filter(
      (item) =>
        item.title.toLowerCase().includes(q) ||
        item.body.toLowerCase().includes(q)
    )
    .slice(0, 20)
    .map((item) => item.id);

  self.postMessage({ id, matches });
});
```

```ts
// main.ts
const worker = new Worker(new URL("./search.worker.ts", import.meta.url), {
  type: "module",
});

worker.addEventListener("message", (event) => {
  const { id, matches } = event.data;
  renderSearchResults(id, matches);
});

// Always terminate workers when unmounting long-lived views
// worker.terminate();
```

## Avoid Serialization Bottlenecks with Transferable Objects

Normally, `postMessage(data)` uses the **Structured Clone Algorithm** to copy data across threads. Copying a 40 MB `ArrayBuffer` (such as an uploaded CSV, audio waveform, or image buffer) can itself block the main thread for 100ms+.

Use **Transferable Objects** to move ownership of binary buffers in **zero-copy `O(1)` time**:

```ts
const buffer = new Uint8Array(10_000_000).buffer;

// Second argument transfers ownership without copying bytes
worker.postMessage({ type: "compress", buffer }, [buffer]);
// Note: `buffer.byteLength` is now 0 on the main thread
```

## High-Value Use Cases for Web Workers

- **Client-side full-text search & fuzzy ranking** over thousands of records.
- **CSV / Excel / PDF generation and parsing** without freezing progress spinners.
- **Markdown syntax highlighting, code formatting, or diff calculation** in browser editors.
- **Image resizing, hashing (`crypto.subtle`), and WebAssembly (Wasm) workloads**.

## When NOT to Use a Web Worker

Spawning a worker incurs ~20–40ms of startup cost and a few megabytes of memory, plus message-passing overhead. Never offload tiny `< 5ms` array filters or simple state updates—only move work off the main thread when Chrome DevTools Performance traces confirm a genuine Long Task blocking user input.
