---
title: 'WebSockets, SSE, and Real-Time Backend Architecture'
date: '2026-12-12'
parent: null
order: 12
author: 'Rafiul Refat'
category: 'backend'
section: 'Backend'
tags: ["backend", "websockets", "sse", "realtime", "system design"]
---

## Introduction

Live chat, collaborative cursors, stock tickers, notification bells, and streaming AI responses all require pushing updates from the server to the client without forcing users to hit Refresh. Choosing the right real-time transport keeps your backend simple, scalable, and easy to deploy.

## Comparing Real-Time Transports

| Transport | Direction | Protocol | Reconnection | Best Use Cases |
| --- | --- | --- | --- | --- |
| **Short Polling** | Client → Server (interval) | Standard HTTP | Automatic | Low-frequency status checks (every 15–60s) |
| **Server-Sent Events (SSE)** | Server → Client (one-way) | Standard HTTP | Built-in (`EventSource`) | Notifications, live logs, dashboards, AI token streaming |
| **WebSockets** | Bidirectional full-duplex | `ws://` / `wss://` upgrade | Custom reconnect logic | Chat rooms, multiplayer games, collaborative editing |

> **Simple rule**: If the client only sends occasional mutations (like posting a chat message via `POST /messages`) while receiving live updates from the server, **SSE + standard HTTP `POST`** is dramatically simpler to load-balance and secure than WebSockets. Reach for WebSockets when you truly need high-frequency, low-latency **two-way** messaging (such as live cursors or voice/game frames).

## Production WebSocket Resilience Essentials

Real networks drop constantly—laptops sleep, phones switch from Wi-Fi to 5G, and load balancers recycle nodes. Every production WebSocket client needs three safeguards:

1. **Heartbeat Ping/Pong**: Detect half-open "zombie" TCP connections within 30 seconds and clean them up on both server and client.
2. **Exponential Backoff with Jitter**: Never reconnect immediately in a tight loop after a server restart, or 100,000 clients will DDoS your backend simultaneously.
3. **Resumable State (Last Event ID)**: Send the last received message/sequence ID on reconnect so the server replays missed events cleanly.

```javascript
export function createReconnectingSocket(url, onMessage) {
  let attempt = 0;
  let socket = null;
  let closedManually = false;

  function connect() {
    socket = new WebSocket(url);

    socket.addEventListener("open", () => {
      attempt = 0;
    });

    socket.addEventListener("message", (event) => {
      onMessage(JSON.parse(event.data));
    });

    socket.addEventListener("close", () => {
      if (closedManually) return;
      const baseDelay = Math.min(30_000, 1000 * 2 ** attempt);
      const jitter = Math.random() * 500;
      attempt += 1;
      setTimeout(connect, baseDelay + jitter);
    });
  }

  connect();

  return {
    send: (payload) => socket?.readyState === WebSocket.OPEN && socket.send(JSON.stringify(payload)),
    close: () => {
      closedManually = true;
      socket?.close();
    },
  };
}
```

## Scaling Beyond a Single Server Instance

A single Node.js server holds WebSocket connections in its own RAM. Once you run two or more backend instances behind a load balancer, User A connected to Server 1 cannot directly broadcast to User B on Server 2.

The standard solution is a **Pub/Sub message broker** (such as **Redis Pub/Sub**, **Redis Streams**, or **NATS**):
1. Server 1 receives a message for `room:42` and publishes it to Redis channel `room:42`.
2. Every server instance subscribed to `room:42` receives the event and forwards it to its locally connected sockets.

## Conclusion

Start with **SSE** for server-to-client feeds and reserve **WebSockets** for high-frequency bidirectional experiences. Adding heartbeats, jittered exponential backoff, and a Redis Pub/Sub fan-out layer turns fragile demos into rock-solid real-time systems.
