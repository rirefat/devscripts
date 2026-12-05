---
title: 'AI Agents and Function Calling'
date: '2026-12-05'
parent: null
order: 5
author: 'Rafiul Refat'
category: 'AI'
section: 'AI'
tags: ["ai", "agents", "function calling", "tool use"]
---

## Introduction

An **AI Agent** is a system where an LLM dynamically decides which actions to take—calling APIs, querying databases, running code, or inspecting files—observes the results, and iterates until a goal is achieved. The mechanism bridging natural language reasoning and deterministic software execution is **Function Calling (Tool Use)**.

## Workflows vs. Autonomous Agents

Before building an open-ended agent, decide how much autonomy the problem truly needs:

| Pattern | Control Flow | Predictability | Best Use Case |
| --- | --- | --- | --- |
| **Deterministic Workflow** | Predefined code graph (router, chain, parallel) | Very high | Support triage, ETL pipelines, document processing |
| **Tool-Using Agent (ReAct Loop)** | LLM chooses tools and loops until done | Medium | Coding assistants, research, multi-step troubleshooting |

Start with deterministic workflows wherever possible; introduce an agent loop only when the number and order of steps cannot be known in advance.

## Defining Clean Tool Schemas

The model never executes your functions directly—it emits structured arguments matching a JSON Schema you provide, and **your application code** validates and executes the function.

```javascript
export const tools = [
  {
    name: "getOrderStatus",
    description:
      "Look up the shipping status and delivery estimate for a customer order ID.",
    parameters: {
      type: "object",
      properties: {
        orderId: {
          type: "string",
          description: "The order identifier, e.g. ORD-94821",
        },
      },
      required: ["orderId"],
    },
  },
];
```

### Writing Tool Descriptions That Prevent Misuse

- State clearly **when** to use the tool and **when not** to use it.
- Keep parameter schemas flat and strict (`enum`, `required`, clear formats).
- Return concise, structured tool responses—avoid dumping 50KB of raw API JSON back into the context window.

## Implementing a Safe Agent Execution Loop

Every production agent loop must enforce strict guardrails: a **maximum step limit**, **argument validation**, **graceful tool error reporting** (returning the error message to the model so it can self-correct), and **timeouts**.

```javascript
export async function runAgentLoop({ modelClient, messages, toolRegistry, maxSteps = 6 }) {
  const conversation = [...messages];

  for (let step = 0; step < maxSteps; step++) {
    const response = await modelClient.generate({ messages: conversation, tools });

    if (!response.toolCalls || response.toolCalls.length === 0) {
      return response.text;
    }

    conversation.push({ role: "assistant", toolCalls: response.toolCalls });

    for (const call of response.toolCalls) {
      const handler = toolRegistry[call.name];
      if (!handler) {
        conversation.push({
          role: "tool",
          toolCallId: call.id,
          content: JSON.stringify({ error: `Unknown tool: ${call.name}` }),
        });
        continue;
      }

      try {
        const result = await handler(call.args);
        conversation.push({
          role: "tool",
          toolCallId: call.id,
          content: JSON.stringify(result),
        });
      } catch (err) {
        conversation.push({
          role: "tool",
          toolCallId: call.id,
          content: JSON.stringify({ error: err.message }),
        });
      }
    }
  }

  throw new Error("Agent exceeded maximum allowed tool steps.");
}
```

## Human-in-the-Loop for Side Effects

Separate tools into two permission tiers:

1. **Read-Only Tools** (search docs, check order status, query metrics): Safe to auto-execute.
2. **State-Mutating Tools** (refund payment, send email, delete records, merge PR): Require explicit user confirmation before execution, showing the exact parameters the agent plans to submit.

## Conclusion

Production AI agents succeed when LLMs handle fuzzy planning while application code enforces strict schemas, bounded execution budgets, scoped permissions, and human approval for destructive actions.
