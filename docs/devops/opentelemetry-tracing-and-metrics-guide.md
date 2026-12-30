---
title: 'OpenTelemetry Essentials: Distributed Tracing, Metrics, and Logs'
date: '2026-12-30'
parent: null
order: 7
author: 'Rafiul Refat'
category: 'devops'
section: 'DevOps & Cloud'
tags: ['devops', 'opentelemetry', 'observability', 'tracing', 'monitoring', 'metrics']
---

Instrument web services once without vendor lock-in using OpenTelemetry—covering traces, spans, W3C traceparent context propagation, OTLP collectors, and sampling strategies.

## Why OpenTelemetry Became the Observability Standard

Historically, switching monitoring providers (Datadog, Grafana Tempo, Honeycomb, Jaeger, New Relic) meant ripping out proprietary SDKs across dozens of repositories. **OpenTelemetry (OTel)** is a vendor-neutral CNCF open standard providing unified APIs, SDKs, and the **OTLP** wire protocol for **Traces**, **Metrics**, and **Logs**.

You instrument your codebase once with OpenTelemetry and route telemetry to any backend via configuration.

## Core OpenTelemetry Concepts

| Concept | What It Represents | Example |
| --- | --- | --- |
| **Trace** | Complete end-to-end journey of one request across all services | `POST /checkout` from edge proxy → API → DB → Stripe |
| **Span** | A single timed operation inside a trace (with parent-child hierarchy) | `SELECT * FROM carts` taking `12.4ms` |
| **Attributes** | Structured key-value metadata attached to a span | `http.route="/orders/:id"`, `db.system="postgresql"` |
| **Context Propagation** | Passing `traceparent` HTTP headers across service boundaries | Links frontend click, API server, and background queue worker |
| **OTel Collector** | Standalone proxy that receives, batches, scrubs PII, samples, and exports OTLP data | Keeps app code fast and decoupled from vendor endpoints |

## Adding Custom Business Spans in TypeScript

Auto-instrumentation captures HTTP routes, `fetch()` calls, Redis commands, and SQL queries automatically. Add lightweight custom spans only around meaningful domain workflows:

```ts
import { SpanStatusCode, trace } from "@opentelemetry/api";

const tracer = trace.getTracer("checkout-service", "1.0.0");

export async function processCheckout(orderId: string, itemCount: number) {
  return tracer.startActiveSpan(
    "checkout.process",
    {
      attributes: {
        "order.id": orderId,
        "order.item_count": itemCount,
      },
    },
    async (span) => {
      try {
        const receipt = await chargeAndFulfill(orderId);
        span.setStatus({ code: SpanStatusCode.OK });
        return receipt;
      } catch (err) {
        span.recordException(err as Error);
        span.setStatus({
          code: SpanStatusCode.ERROR,
          message: err instanceof Error ? err.message : "Checkout failed",
        });
        throw err;
      } finally {
        span.end();
      }
    }
  );
}
```

## Correlating Structured Logs with Traces

The real superpower of OpenTelemetry appears when you inject `traceId` and `spanId` into every JSON log line. When an error alert fires in your logs, clicking its `traceId` opens the exact waterfall flamegraph showing which downstream SQL query or third-party API timed out.

## Controlling Telemetry Costs: Cardinality & Sampling

Unbounded observability bills happen for two predictable reasons:

1. **High-cardinality metric labels**: Never put `userId`, `orderId`, or raw URL paths (`/users/98214`) as **metric** labels—every unique value creates a brand-new time series in Prometheus/Datadog. Use route templates (`/users/:id`) for metrics, and put high-cardinality IDs (`user.id`, `order.id`) on **trace spans and logs** instead.
2. **Smart trace sampling**: At high traffic (`10,000 req/s`), storing 100% of healthy `200 OK` traces wastes money. Use **head sampling** (e.g., 5%–10% baseline) or **tail-based sampling** in the OTel Collector to keep **100% of errors (`5xx`) and slow outliers (`> 1s`)** while sampling routine fast requests down to 1%.

## Quick Rollout Checklist

- Export over **OTLP/HTTP or OTLP/gRPC** to an OpenTelemetry Collector instead of directly to vendor APIs.
- Always scrub sensitive attributes (`authorization`, `cookie`, raw emails, credit cards) in the Collector processor pipeline.
- Follow official **OpenTelemetry Semantic Conventions** (`http.request.method`, `db.system`, `service.name`) so pre-built dashboards and latency graphs work out of the box.
