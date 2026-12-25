---
title: 'Graceful Shutdown, Health Checks, and Process Lifecycle in Node.js'
date: '2026-12-25'
parent: null
order: 15
author: 'Rafiul Refat'
category: 'backend'
section: 'Backend'
tags: ['backend', 'nodejs', 'graceful-shutdown', 'health-checks', 'reliability']
---

Prevent dropped HTTP requests, corrupted database transactions, and deployment 502 errors in Node.js by implementing SIGTERM graceful shutdown, readiness probes, and timeout safeguards.

## Why Deployments Cause 502 Errors Without Graceful Shutdown

When Kubernetes, ECS, Render, or `systemd` deploys a new release or scales down a container, it sends **`SIGTERM`** to your Node.js process and waits a grace period (typically 30 seconds) before force-killing it with **`SIGKILL`**.

If your server ignores `SIGTERM`—or calls `process.exit(0)` immediately—every in-flight checkout request, active SQL transaction, and buffered log line gets severed mid-flight, causing users to see `502 Bad Gateway` errors on every single deploy.

## The Five-Step Graceful Shutdown Sequence

A production-safe shutdown drains traffic in a strict order:

1. **Mark readiness unhealthy (`isShuttingDown = true`)**: `/readyz` immediately starts returning `503 Service Unavailable` so load balancers stop sending new traffic.
2. **Wait briefly for load balancer propagation** (optional 2–5s in Kubernetes so kube-proxy/Ingress finishes removing the pod IP from endpoints).
3. **Stop accepting new connections (`server.close()`)**: Keeps existing HTTP requests running until they finish their responses, while closing idle keep-alive sockets.
4. **Close downstream dependencies cleanly**: Drain PostgreSQL pools (`pool.end()`), quit Redis clients (`redis.quit()`), flush telemetry/logs, and pause queue workers.
5. **Enforce a hard safety timer**: If a stuck socket hangs beyond your grace window (e.g., 25s), log the timeout and exit `1` cleanly instead of hanging forever until `SIGKILL`.

## Production Node.js Graceful Shutdown Implementation

```ts
import http from "node:http";

let isShuttingDown = false;

const server = http.createServer((req, res) => {
  if (req.url === "/healthz") {
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ status: "alive" }));
    return;
  }

  if (req.url === "/readyz") {
    const code = isShuttingDown ? 503 : 200;
    res.writeHead(code, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ status: isShuttingDown ? "draining" : "ready" }));
    return;
  }

  res.writeHead(200, { "Content-Type": "application/json" });
  res.end(JSON.stringify({ ok: true }));
});

// Match load balancer idle timeout (e.g., AWS ALB default is 60s -> set Node higher)
server.keepAliveTimeout = 65_000;
server.headersTimeout = 66_000;

async function shutdown(signal: string) {
  if (isShuttingDown) return;
  isShuttingDown = true;
  console.info(`Received ${signal}. Draining connections...`);

  const forceExitTimer = setTimeout(() => {
    console.error("Graceful shutdown timed out; forcing exit.");
    process.exit(1);
  }, 25_000);
  forceExitTimer.unref();

  server.close(async (err) => {
    if (err) {
      console.error("Error closing HTTP server:", err);
      process.exit(1);
    }

    try {
      // Close DB pools, Redis, and background workers here
      // await dbPool.end();
      // await redis.quit();
      console.info("All resources closed cleanly.");
      process.exit(0);
    } catch (cleanupErr) {
      console.error("Error during resource cleanup:", cleanupErr);
      process.exit(1);
    }
  });
}

process.on("SIGTERM", () => void shutdown("SIGTERM"));
process.on("SIGINT", () => void shutdown("SIGINT"));
```

## The Hidden `keepAliveTimeout` 502 Trap

Node.js defaults `server.keepAliveTimeout` to **5 seconds**, while cloud load balancers (AWS ALB, Nginx, GCP) often reuse pooled connections for **60 seconds**. If Node closes an idle socket at second 5 right as the load balancer sends a new request over it, users get intermittent `502 Bad Gateway` errors under normal load.

**Fix**: Always set `server.keepAliveTimeout` **higher** than your load balancer's idle timeout (e.g., `65_000` ms for a 60s ALB) and `server.headersTimeout` slightly higher (`66_000` ms).

## Liveness vs. Readiness Probes

| Probe | Endpoint | Checks | On Failure |
| --- | --- | --- | --- |
| **Liveness** | `/healthz` | Event loop responsive; process alive | Orchestrator **restarts** the container |
| **Readiness** | `/readyz` | Not shutting down + DB/cache reachable | Load balancer **removes** pod from traffic without killing it |

## Handle Fatal Uncaught Errors Cleanly

If `uncaughtException` or `unhandledRejection` fires, your process memory may be in an unknown state. Log the error with structured context, trigger `shutdown("uncaughtException")`, and let your process supervisor spin up a clean replacement instance—never swallow `uncaughtException` and keep serving traffic indefinitely.
