---
title: 'Kubernetes Core Concepts for Web Developers'
date: '2026-12-13'
parent: null
order: 4
author: 'Rafiul Refat'
category: 'devops'
section: 'DevOps & Cloud'
tags: ['devops', 'kubernetes', 'containers', 'docker', 'cloud']
---

Understand Kubernetes core objects—Pods, Deployments, Services, Ingress, ConfigMaps, and Probes—without drowning in cluster administration jargon.

## Why Kubernetes Exists

Docker solves packaging one application consistently into a container. **Kubernetes (K8s)** solves running dozens or hundreds of containers reliably across multiple machines: restarting crashed containers, rolling out zero-downtime updates, auto-scaling replicas when traffic surges, and routing internal and external traffic automatically.

## The Essential Kubernetes Objects

You only need to understand seven objects to feel comfortable deploying and debugging web applications on Kubernetes:

| Object | Plain-English Role |
| --- | --- |
| **Pod** | Smallest deployable unit (usually 1 app container + shared IP/storage); ephemeral and replaceable |
| **Deployment** | Declares desired replica count, container image, and rolling-update strategy for stateless Pods |
| **Service** | Stable internal DNS name and load-balanced IP pointing to healthy Pods matching a label selector |
| **Ingress / Gateway** | Routes external HTTPS traffic by hostname/path (`api.example.com/v1`) to internal Services |
| **ConfigMap** | Stores non-sensitive runtime configuration (feature flags, log level, public URLs) |
| **Secret** | Stores sensitive credentials (DB URLs, API keys) injected as env vars or mounted files |
| **HPA (HorizontalPodAutoscaler)** | Automatically scales Deployment replicas up/down based on CPU, memory, or custom metrics |

## A Production-Ready Deployment Manifest

Notice how health probes and resource requests/limits protect both your app and the cluster:

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: web-api
spec:
  replicas: 3
  selector:
    matchLabels:
      app: web-api
  template:
    metadata:
      labels:
        app: web-api
    spec:
      containers:
        - name: web-api
          image: ghcr.io/myorg/web-api:1.14.2
          ports:
            - containerPort: 3000
          resources:
            requests:
              cpu: "250m"
              memory: "256Mi"
            limits:
              memory: "512Mi"
          readinessProbe:
            httpGet:
              path: /readyz
              port: 3000
            initialDelaySeconds: 5
            periodSeconds: 10
          livenessProbe:
            httpGet:
              path: /healthz
              port: 3000
            initialDelaySeconds: 15
            periodSeconds: 20
```

### Readiness vs. Liveness Probes

- **Readiness Probe**: Controls whether the Service sends live user traffic to the Pod. If a Pod is warming up caches or temporarily lost DB connectivity, failing readiness cleanly removes it from traffic rotation without killing it.
- **Liveness Probe**: Controls whether Kubernetes restarts the container. Use it only to detect deadlocked or stuck processes—never fail liveness because a downstream third-party API is slow, or Kubernetes will restart-loop every healthy Pod.

## Everyday `kubectl` Debugging Commands

```bash
# Inspect Pod status and restarts
kubectl get pods -l app=web-api

# See why a Pod is Pending, ImagePullBackOff, or CrashLoopBackOff
kubectl describe pod <pod-name>

# Tail live logs (add --previous to view logs from a crashed container)
kubectl logs -f <pod-name> --previous

# Forward a remote Service port to localhost for safe local debugging
kubectl port-forward svc/web-api 8080:80
```

## When NOT to Use Kubernetes

Kubernetes brings serious operational complexity (cluster upgrades, RBAC, networking, ingress controllers). For small teams running 1–5 standard web services, managed PaaS platforms (Vercel, Fly.io, Render, Railway, AWS ECS/App Runner) deliver 95% of the reliability with a fraction of the maintenance burden. Adopt Kubernetes when multi-service scale, custom workloads, or hybrid-cloud portability clearly justify the investment.
