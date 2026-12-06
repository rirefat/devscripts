---
title: 'Model Context Protocol (MCP) Explained Simply'
date: '2026-12-06'
parent: null
order: 12
author: 'Rafiul Refat'
category: 'AI'
section: 'AI'
tags: ["ai", "mcp", "agents", "integration", "architecture"]
---

## Introduction

Every AI assistant becomes far more useful once it can read your GitHub issues, query a database, inspect documentation, or check deployment logs. Before standardization, connecting `M` different AI apps to `N` different external services meant writing and maintaining `M × N` custom one-off integrations.

The **Model Context Protocol (MCP)** solves this by acting like **USB-C for AI applications**: an open, standardized JSON-RPC protocol that lets any AI host connect cleanly to any compliant tool or data server.

## How MCP Architecture Works

MCP splits responsibilities into three straightforward roles:

- **Host**: The user-facing AI application (an IDE, CLI assistant, desktop app, or web agent) that coordinates the LLM and enforces user consent.
- **Client**: A protocol connector inside the host that maintains a 1-to-1 connection with a specific MCP server.
- **Server**: A lightweight program exposing focused capabilities—such as querying Postgres, searching docs, or managing Linear tickets—over a standard schema.

```text
User  <-->  AI Host (IDE / Web App)
               ├── MCP Client  <-->  GitHub MCP Server
               ├── MCP Client  <-->  Docs MCP Server
               └── MCP Client  <-->  Database MCP Server
```

Because every server speaks the same protocol, building a server **once** lets every MCP-compatible AI app use it immediately without custom glue code.

## The Three Core MCP Primitives

MCP organizes everything a server can expose into three clean concepts:

| Primitive | Who Controls It? | Purpose | Examples |
| --- | --- | --- | --- |
| **Tools** | Model-controlled (with approval) | Executable actions with typed JSON Schema inputs | `search_docs`, `create_issue`, `run_sql_readonly` |
| **Resources** | Application-controlled | Read-only contextual data addressed by URI | `docs://getting-started`, `file:///package.json`, `db://schema` |
| **Prompts** | User-controlled | Reusable, parameterized prompt templates / slash commands | `review-pr`, `explain-error`, `draft-release-notes` |

Keeping these three primitives separate makes systems cleaner: read-only reference data stays in **Resources**, side-effect actions stay gated in **Tools**, and team workflows live in **Prompts**.

## Transport Options: Local vs. Remote

MCP supports two main transport layers depending on where the server runs:

1. **`stdio` (Standard Input / Output)**: The host launches the server as a local subprocess and communicates over `stdin`/`stdout`. Ideal for local developer tools (filesystem, Git, local databases) with zero network exposure.
2. **Streamable HTTP**: The server runs as a remote web service using standard HTTP `POST` and optional Server-Sent Events (SSE) for streaming notifications. Ideal for shared team tools, SaaS integrations, and OAuth-protected APIs.

## Designing a Great MCP Tool Server

Good MCP servers are designed for **LLM ergonomics**, not as raw 1-to-1 mirrors of 80 REST endpoints:

- **Expose high-level, task-oriented tools**: Prefer one focused `search_documentation(query, category)` tool over forcing the model to chain five low-level API calls.
- **Keep responses concise**: Return clean, structured summaries rather than giant raw payloads that blow up the host's context window.
- **Write actionable error messages**: If a parameter is invalid, tell the model *why* and what valid values look like so it can recover on the next step.

```javascript
// Conceptual structure of a clean, read-only MCP tool definition
export const searchDocsTool = {
  name: "search_docs",
  description:
    "Search DevScripts documentation by keyword and optional category. Returns matching titles, URLs, and short excerpts.",
  inputSchema: {
    type: "object",
    properties: {
      query: { type: "string", description: "Search keywords (e.g. 'event loop')" },
      category: {
        type: "string",
        enum: ["frontend", "backend", "ai", "web development"],
        description: "Optional category filter",
      },
      limit: { type: "number", default: 5, maximum: 15 },
    },
    required: ["query"],
  },
};
```

## Security Essentials When Using MCP

1. **Principle of Least Privilege**: Give database MCP servers read-only credentials unless write access is explicitly required.
2. **Explicit User Consent**: Hosts should always display tool name and parameters and ask for confirmation before running state-changing tools.
3. **Treat External Tool Outputs as Untrusted**: Data returned from third-party issues, emails, or web pages can contain indirect prompt injections—never blindly trust external outputs to trigger privileged actions.

## Conclusion

MCP turns messy, brittle AI integrations into a clean, reusable ecosystem. By separating Tools, Resources, and Prompts behind a standard protocol—and designing concise, least-privilege servers—you can connect AI models to real engineering workflows safely and sustainably.
