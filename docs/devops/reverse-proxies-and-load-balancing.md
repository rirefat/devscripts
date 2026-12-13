---
title: 'Reverse Proxies, Nginx, and Load Balancing'
date: '2026-12-14'
parent: null
order: 1
author: 'Rafiul Refat'
category: 'devops'
section: 'DevOps & Cloud'
tags: ['devops', 'nginx', 'reverse-proxy', 'load-balancing', 'networking']
---

In production, web applications rarely listen directly on public ports `80` and `443`. Instead, a **reverse proxy** such as Nginx, Caddy, Envoy, or a managed cloud load balancer sits in front of your application servers to terminate HTTPS, compress responses, enforce timeouts, and route traffic safely across multiple backend instances.

## What a Reverse Proxy Does

Unlike a forward proxy (which acts on behalf of clients), a reverse proxy acts on behalf of your servers:

- **TLS / HTTPS termination**: Decrypts incoming HTTPS traffic at the edge and forwards requests over a private network to upstream containers.
- **Load balancing & health checks**: Distributes requests across multiple backend instances and automatically stops routing to unhealthy nodes.
- **Compression & static caching**: Compresses responses with Brotli/Gzip and buffers slow client connections so Node.js/Python workers stay free.
- **Security boundary**: Shields internal ports, enforces request size limits, strips sensitive headers, and applies rate limits before requests reach app code.

## Common Load Balancing Algorithms

| Algorithm | Behavior | Best For |
| --- | --- | --- |
| **Round Robin** | Sends requests sequentially to each healthy server | Uniform instances handling fast, similar-cost requests |
| **Least Connections** | Routes to the server with the fewest active connections | Variable request durations (SSR, streaming, WebSockets) |
| **Weighted** | Sends proportionally more traffic to larger machines | Mixed hardware sizes or gradual canary rollouts |
| **IP / Consistent Hash** | Maps a client key to the same upstream consistently | Edge caches or stateful affinity where unavoidable |

## Production-Ready Nginx Reverse Proxy Config

A clean Nginx reverse proxy forwards real client IP and protocol headers, enforces upstream timeouts, and supports WebSocket upgrades:

```nginx
upstream app_cluster {
  least_conn;
  server 10.0.1.10:3000 max_fails=3 fail_timeout=15s;
  server 10.0.1.11:3000 max_fails=3 fail_timeout=15s;
  keepalive 32;
}

server {
  listen 443 ssl http2;
  server_name app.example.com;

  client_max_body_size 10m;

  location / {
    proxy_pass http://app_cluster;
    proxy_http_version 1.1;

    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;
    proxy_set_header Upgrade $http_upgrade;
    proxy_set_header Connection "upgrade";

    proxy_connect_timeout 5s;
    proxy_read_timeout 30s;
  }
}
```

### Key Directives Explained

1. **`keepalive 32` + `proxy_http_version 1.1`**: Reuses TCP connections between Nginx and your upstream servers, dramatically reducing handshake overhead under load.
2. **`X-Forwarded-For` and `X-Forwarded-Proto`**: Tell your application the real client IP and that the original connection used HTTPS (critical for secure cookies and rate limiters—only trust these headers from your proxy!).
3. **`max_fails` and `fail_timeout`**: Passive health checks that temporarily eject a crashing upstream server so users do not keep hitting dead nodes.

## Health Check Endpoints

Expose two distinct endpoints for orchestrators and load balancers:

- **Liveness (`/healthz`)**: Returns `200 OK` if the process event loop is responsive (never run slow database queries here).
- **Readiness (`/readyz`)**: Verifies critical dependencies (database pool, cache connection) are ready to serve traffic before the load balancer adds the instance to the active pool.
