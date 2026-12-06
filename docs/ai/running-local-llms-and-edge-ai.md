---
title: 'Running Local LLMs and Edge AI'
date: '2026-12-06'
parent: null
order: 15
author: 'Rafiul Refat'
category: 'AI'
section: 'AI'
tags: ["ai", "local llm", "edge ai", "quantization", "ollama"]
---

## Introduction

Cloud LLM APIs offer frontier intelligence with zero hardware setup, yet there are many situations where sending data over the internet is undesirable or impossible. Today's compact open-weights models (3B to 32B parameters) run smoothly on laptops, private servers, and even directly inside modern web browsers via **WebGPU**.

This guide explains when local and edge AI make sense, how quantization shrinks massive models onto everyday hardware, and how to integrate local models cleanly into your apps.

## Cloud APIs vs. Local & Edge Models

| Factor | Cloud LLM APIs | Local / Self-Hosted LLMs | Browser / Edge AI (WebGPU) |
| --- | --- | --- | --- |
| **Data Privacy** | Data leaves your network (subject to vendor terms) | 100% on-premises / private VPC | Never leaves the user's device |
| **Per-Token Cost** | Pay per token | Fixed hardware / electricity cost | Zero server inference cost |
| **Offline Support** | Requires internet | Works on local network / airplane | Works completely offline |
| **Peak Reasoning Power** | Highest (frontier models) | Strong for focused tasks (7B–70B) | Best for lightweight tasks (0.5B–4B) |
| **Setup & Ops** | Instant API key | Manage GPUs, scaling, and updates | Handle initial model download & caching |

## Quantization Explained Simply

A 7-billion parameter model stored in standard 16-bit floating point (`FP16`) takes roughly **14 GB of RAM** just to load the weights. **Quantization** compresses each weight from 16 bits down to 8-bit or 4-bit numbers—similar to compressing a lossless audio file into a high-bitrate MP3—slashing memory usage by **2x to 4x** with surprisingly small quality loss.

### Quick Memory Rule of Thumb

To estimate the RAM/VRAM needed to run a model comfortably (weights + KV cache overhead):

- **FP16 (16-bit)**: `~2.2 GB` per 1B parameters (8B model ≈ 18 GB)
- **Q8_0 (8-bit)**: `~1.1 GB` per 1B parameters (8B model ≈ 9 GB)
- **Q4_K_M (4-bit sweet spot)**: `~0.65 GB` per 1B parameters (8B model ≈ 5.5 GB)

For most local development and production self-hosting, **4-bit (`Q4_K_M`)** or **8-bit (`Q8_0`)** quantization offers the best balance of speed, memory footprint, and accuracy.

## Popular Tools in the Local & Edge Ecosystem

- **Ollama**: Developer-friendly local runtime for macOS, Linux, and Windows with one-command model downloads (`ollama run llama3.2`) and an OpenAI-compatible HTTP API.
- **llama.cpp / GGUF**: Ultra-optimized C++ inference engine powering CPU, Apple Silicon Metal, and CUDA execution across consumer hardware.
- **vLLM / SGLang**: High-throughput production serving engines with continuous batching and PagedAttention for serving multiple concurrent users on dedicated GPUs.
- **Transformers.js & WebLLM**: Run quantized embeddings and small chat models directly inside the browser using WebAssembly and WebGPU.

## Connecting to a Local Model with Zero Vendor Lock-In

Because tools like Ollama and vLLM expose an OpenAI-compatible `/v1/chat/completions` endpoint, switching between a local dev model and a hosted production model can be controlled entirely through environment variables:

```javascript
const BASE_URL = process.env.LLM_BASE_URL || "http://localhost:11434/v1";
const MODEL = process.env.LLM_MODEL || "qwen2.5-coder:7b";

export async function askLocalModel(prompt) {
  const response = await fetch(`${BASE_URL}/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(process.env.LLM_API_KEY
        ? { Authorization: `Bearer ${process.env.LLM_API_KEY}` }
        : {}),
    },
    body: JSON.stringify({
      model: MODEL,
      temperature: 0.2,
      messages: [
        { role: "system", content: "You are a concise, helpful engineering assistant." },
        { role: "user", content: prompt },
      ],
    }),
  });

  if (!response.ok) {
    throw new Error(`Local LLM request failed (${response.status})`);
  }

  const data = await response.json();
  return data.choices[0]?.message?.content ?? "";
}
```

## Smart Hybrid Architecture

You do not have to choose exclusively between local and cloud AI. Many modern apps combine both:

- Run **local/edge models** for instant autocomplete, local embeddings, PII redaction, and offline drafts.
- Escalate to **cloud frontier models** only when the user opts into complex deep research or multi-file architectural synthesis.

## Conclusion

Local LLMs and Edge AI have matured from hobby experiments into practical engineering tools. By understanding quantization memory math, picking the right runtime (`Ollama` for dev, `vLLM` for multi-user GPU servers, `WebGPU` for private client-side tasks), and abstracting behind standard API interfaces, you gain full control over privacy, latency, and long-term cost.
