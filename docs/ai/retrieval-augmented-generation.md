---
title: 'Retrieval-Augmented Generation (RAG) Architecture'
date: '2026-12-05'
parent: null
order: 3
author: 'Rafiul Refat'
category: 'AI'
section: 'AI'
tags: ["ai", "rag", "search", "llm", "architecture"]
---

## Introduction

**Retrieval-Augmented Generation (RAG)** connects an LLM to your own live, private, or domain-specific knowledge base at query time. Instead of relying solely on static pre-training weights, a RAG pipeline retrieves the most relevant passages for a user's question and injects them into the prompt so the model generates grounded, up-to-date answers with citations.

## End-to-End RAG Pipeline

A production RAG system consists of two distinct pipelines:

1. **Offline Indexing (Ingestion) Pipeline**:
   - Load documents (Markdown, PDFs, database records, APIs).
   - Clean and normalize text while preserving metadata (`source`, `title`, `updatedAt`, `permissions`).
   - Split documents into semantically coherent **chunks**.
   - Generate vector embeddings and store both vectors and lexical text in your search index.
2. **Online Query (Retrieval + Generation) Pipeline**:
   - Rewrite or expand the user query (especially for multi-turn follow-up questions).
   - Retrieve candidate chunks via **hybrid search** (dense vectors + BM25 keyword search).
   - Re-rank top candidates with a cross-encoder reranker.
   - Assemble a token-budgeted context block and generate a cited response.

## Chunking Strategies Compared

Poor chunking is the #1 cause of weak RAG quality. Chunks that are too small lose context; chunks that are too large dilute embedding precision and waste tokens.

| Strategy | How It Works | Best For |
| --- | --- | --- |
| **Fixed-Size with Overlap** | Split every ~400–600 tokens with 10–15% overlap | Unstructured plain text |
| **Structure-Aware (Markdown / AST)** | Split on headings (`##`, `###`), paragraphs, or functions | Technical docs, codebases |
| **Parent-Child Retrieval** | Index small chunks for search, pass larger parent section to LLM | High precision + rich generation context |

## Why Hybrid Search Beats Vector-Only Search

Dense vector search excels at semantic similarity (*"how to cancel plan"* matching *"subscription termination"*), but often misses exact identifiers like error codes (`ERR_CONN_REFUSED`), product SKUs, or function names (`useDebounce`).

Combining **BM25 lexical search** and **vector search** using **Reciprocal Rank Fusion (RRF)** gives you the strengths of both:

```javascript
export function reciprocalRankFusion(rankedLists, k = 60) {
  const scores = new Map();

  for (const list of rankedLists) {
    list.forEach((docId, index) => {
      const prev = scores.get(docId) ?? 0;
      scores.set(docId, prev + 1 / (k + index + 1));
    });
  }

  return Array.from(scores.entries())
    .sort((a, b) => b[1] - a[1])
    .map(([docId, score]) => ({ docId, score }));
}
```

## Grounding, Citations, and Access Control

- **Inline Citations**: Label each retrieved chunk (`[1]`, `[2]`) and instruct the model to cite chunk numbers for every factual claim so users can verify sources.
- **Document-Level Permissions (ACLs)**: Enforce user/tenant authorization filters **inside the retrieval query** (metadata pre-filtering), never after the LLM has already seen restricted documents.
- **Freshness**: Trigger incremental re-indexing on document updates/deletes via webhooks or queues rather than periodic full rebuilds.

## Diagnosing Common RAG Failures

When a RAG answer is wrong, isolate **where** it failed before tweaking prompts:

1. **Retrieval miss**: The right chunk wasn't in the top-K results → improve chunking, add hybrid search, or add query rewriting.
2. **Ranking miss**: The right chunk was retrieved at rank #18 but cut off at top-5 → add a reranker.
3. **Generation / Grounding miss**: The right chunk was in the prompt, yet the model ignored it or hallucinated → tighten system instructions and lower `temperature`.

## Conclusion

Effective RAG is mostly a **search and information-retrieval engineering problem**. Investing in structure-aware chunking, hybrid search with RRF, reranking, permission pre-filtering, and independent retrieval evaluation will yield far greater gains than prompt tweaks alone.
