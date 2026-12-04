---
title: 'Node.js Architecture and the Event Loop'
date: '2026-12-04'
parent: null
order: 8
author: 'Rafiul Refat'
category: 'backend'
section: 'Backend'
tags: ["backend", "nodejs", "event loop", "asynchronous programming"]
---

## Introduction

**Node.js** powers high-throughput APIs, real-time messaging backends, and microservices by running JavaScript outside the browser on an **event-driven, non-blocking I/O** architecture. Rather than spawning a new OS thread for every incoming HTTP connection, Node.js handles thousands of concurrent I/O operations on a single main JavaScript thread.

Understanding how V8, `libuv`, the Event Loop phases, and microtask queues work together is essential for writing fast, reliable backend services and diagnosing latency spikes in production.

## Core Building Blocks of Node.js

Node.js is composed of three primary layers working together:

- **V8 JavaScript Engine**: Compiles and executes your JavaScript code, manages the call stack, and handles heap memory allocation and garbage collection.
- **Node.js Core APIs & C++ Bindings**: Expose system capabilities (`fs`, `http`, `crypto`, `stream`, `net`) to JavaScript.
- **libuv**: A cross-platform C library that implements the **Event Loop**, asynchronous OS networking (`epoll` on Linux, `kqueue` on macOS, `IOCP` on Windows), and a fixed-size **Thread Pool** (defaulting to 4 threads via `UV_THREADPOOL_SIZE`) for operations without native async OS primitives (such as file system I/O, DNS lookups, `crypto.scrypt`, and `zlib` compression).

### Single-Threaded Does Not Mean Single-Core Only

Your JavaScript executes on one main thread per process, while `libuv` offloads blocking I/O and cryptographic work to the OS kernel or its worker thread pool. When an offloaded operation completes, `libuv` queues its callback for the Event Loop to execute on the main thread.

## The Phases of the Event Loop

Each iteration ("tick") of the Node.js Event Loop moves through six ordered phases. Each phase maintains a FIFO queue of callbacks to execute before advancing to the next phase.

| Phase | Responsibilities |
| --- | --- |
| **1. Timers** | Executes callbacks scheduled by `setTimeout()` and `setInterval()` whose thresholds have elapsed |
| **2. Pending Callbacks** | Executes I/O callbacks deferred to the next loop iteration (e.g., certain TCP error callbacks) |
| **3. Idle, Prepare** | Internal `libuv` housekeeping phase |
| **4. Poll** | Retrieves new I/O events, executes I/O callbacks (sockets, HTTP requests, file reads), and blocks briefly when idle if timers are pending |
| **5. Check** | Executes `setImmediate()` callbacks immediately after the Poll phase finishes |
| **6. Close Callbacks** | Executes close event handlers (e.g., `socket.on('close', ...)`) |

## Microtasks vs. Macrotasks Execution Order

Between every phase transition—and right after the synchronous call stack unwinds—Node.js drains two high-priority **microtask queues**:

1. **`process.nextTick()` queue** (highest priority, drained first)
2. **Promise microtask queue** (`.then()`, `.catch()`, `.finally()`, `await` continuations, `queueMicrotask()`)

```javascript
import fs from "node:fs";

console.log("1. Synchronous start");

setTimeout(() => console.log("5. setTimeout (Timers phase)"), 0);

setImmediate(() => console.log("6. setImmediate (Check phase)"));

Promise.resolve().then(() => console.log("4. Promise microtask"));

process.nextTick(() => console.log("3. process.nextTick"));

fs.readFile(new URL(import.meta.url), () => {
  setTimeout(() => console.log("8. setTimeout inside I/O"), 0);
  setImmediate(() => console.log("7. setImmediate inside I/O (runs before timer)"));
});

console.log("2. Synchronous end");
```

### Why `setImmediate` Always Beats `setTimeout(0)` Inside an I/O Callback

Inside the `fs.readFile` callback, execution is currently in the **Poll** phase. The very next phase in the cycle is **Check** (`setImmediate`), whereas **Timers** (`setTimeout`) will not run until the next loop iteration. Therefore, inside I/O callbacks, `setImmediate` deterministically runs before `setTimeout(..., 0)`.

## Avoiding Event Loop Blocking in Production

Because all incoming requests share the main JS thread, a single synchronous CPU-heavy task stalls **every** connected user until it finishes.

### Common Pitfalls That Block the Loop

- Synchronous filesystem or crypto calls (`fs.readFileSync`, `crypto.pbkdf2Sync`) inside request handlers.
- Catastrophic backtracking Regular Expressions (ReDoS) on untrusted user input.
- Parsing or serializing massive multi-megabyte JSON payloads synchronously.
- Deep recursive `process.nextTick()` loops, which starve the Poll phase and prevent I/O from ever executing.

### Solutions for CPU-Intensive and Large Data Work

#### 1. Stream Large Payloads Instead of Buffering in Memory

```javascript
import fs from "node:fs";
import { pipeline } from "node:stream/promises";
import zlib from "node:zlib";

export async function compressLogFile(inputPath, outputPath) {
  await pipeline(
    fs.createReadStream(inputPath),
    zlib.createGzip(),
    fs.createWriteStream(outputPath)
  );
}
```

#### 2. Offload CPU-Bound Work to Worker Threads

Use `node:worker_threads` for heavy computation (image resizing, PDF generation, data crunching) so the main Event Loop stays responsive for HTTP traffic.

```javascript
import { Worker } from "node:worker_threads";

export function runHeavyTask(payload) {
  return new Promise((resolve, reject) => {
    const worker = new Worker(new URL("./heavy-worker.mjs", import.meta.url), {
      workerData: payload,
    });
    worker.once("message", resolve);
    worker.once("error", reject);
    worker.once("exit", (code) => {
      if (code !== 0) {
        reject(new Error(`Worker exited with status code ${code}`));
      }
    });
  });
}
```

#### 3. Monitor Event Loop Lag

In production backends, track Event Loop delay using `perf_hooks.monitorEventLoopDelay()` and alert when p99 lag exceeds ~50–100 ms—it is often the earliest warning sign of CPU starvation or memory pressure.

## Conclusion

Node.js achieves high concurrency by pairing V8's fast execution with `libuv`'s asynchronous Event Loop and worker thread pool. By respecting the Event Loop phases, avoiding synchronous blocking work on the main thread, streaming large payloads, and offloading heavy CPU jobs to Worker Threads, you can build low-latency backend systems that scale reliably under load.
