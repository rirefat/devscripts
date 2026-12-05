---
title: 'Streaming AI Responses in Web Applications'
date: '2026-12-05'
parent: null
order: 9
author: 'Rafiul Refat'
category: 'AI'
section: 'AI'
tags: ["ai", "streaming", "sse", "nextjs", "web performance"]
---

## Introduction

Generating a 400-word response from an LLM can take 5 to 15 seconds. Waiting for the entire completion before sending an HTTP response leaves users staring at a blank loading spinner.

**Streaming** delivers tokens incrementally over a single HTTP connection using standard **Web Streams (`ReadableStream`)** and **Server-Sent Events (SSE)**—cutting perceived wait time down to the Time to First Token (often under 500 ms).

## Why SSE Over WebSockets for Text Generation?

| Transport | Direction | Infrastructure Fit | Best For |
| --- | --- | --- | --- |
| **Server-Sent Events (SSE)** | Server → Client | Standard HTTP/2, works cleanly with serverless & CDNs | Chat replies, summaries, code generation |
| **WebSockets** | Bidirectional full-duplex | Stateful connections required | Real-time voice, live audio/video, collaborative sessions |

For standard request-response text streaming, SSE over `fetch()` is simpler, stateless, automatically works with standard auth headers, and deploys cleanly on edge/serverless platforms.

## Server-Side Streaming Route Handler (Next.js App Router)

Always forward `request.signal` so that if a user clicks **Stop** or navigates away, the server cancels upstream model generation immediately instead of wasting tokens.

```typescript
export async function POST(request: Request) {
  const { prompt } = await request.json();
  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    async start(controller) {
      try {
        for await (const chunk of streamModelTokens(prompt, {
          signal: request.signal,
        })) {
          if (request.signal.aborted) break;
          const payload = `data: ${JSON.stringify({ token: chunk })}\n\n`;
          controller.enqueue(encoder.encode(payload));
        }
        controller.enqueue(encoder.encode("data: [DONE]\n\n"));
      } catch (error) {
        if (!request.signal.aborted) {
          const errPayload = `data: ${JSON.stringify({ error: "Stream interrupted" })}\n\n`;
          controller.enqueue(encoder.encode(errPayload));
        }
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    },
  });
}
```

## Client-Side Consumption with Cancellation (`AbortController`)

Use `TextDecoder({ stream: true })` to decode UTF-8 multi-byte characters safely across arbitrary chunk boundaries, and buffer incomplete SSE lines before parsing JSON:

```typescript
export async function consumeAiStream(
  prompt: string,
  onToken: (token: string) => void,
  signal: AbortSignal
) {
  const response = await fetch("/api/ai/stream", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ prompt }),
    signal,
  });

  if (!response.ok || !response.body) {
    throw new Error(`Request failed with status ${response.status}`);
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split("\n\n");
    buffer = lines.pop() ?? "";

    for (const block of lines) {
      if (!block.startsWith("data: ")) continue;
      const raw = block.slice(6).trim();
      if (raw === "[DONE]") return;

      const parsed = JSON.parse(raw);
      if (parsed.error) throw new Error(parsed.error);
      if (parsed.token) onToken(parsed.token);
    }
  }
}
```

## Frontend Rendering Best Practices

1. **Provide a Stop button**: Bind an `AbortController` so users can halt long generations immediately.
2. **Avoid re-parsing the entire Markdown tree on every single token**: Batch UI updates via `requestAnimationFrame` or split completed paragraphs from the active streaming block.
3. **Smart auto-scroll**: Auto-scroll only while the user is already near the bottom; stop hijacking scroll as soon as the user scrolls up to read earlier text.
4. **Disable response buffering on reverse proxies**: Set `Cache-Control: no-cache, no-transform` (and `X-Accel-Buffering: no` when behind Nginx) so proxies flush chunks immediately.

## Conclusion

Streaming with Web Streams, SSE, and `AbortController` transforms slow AI wait times into responsive, interactive web experiences while preventing wasted server compute on cancelled requests.
