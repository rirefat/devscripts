---
title: 'Hybrid Search in RAG: Combining BM25, Vector Search, and Reranking'
date: '2026-12-25'
parent: null
order: 18
author: 'Rafiul Refat'
category: 'AI'
section: 'AI'
tags: ['ai', 'rag', 'hybrid-search', 'bm25', 'vector-search', 'reranking']
---

Improve RAG retrieval accuracy dramatically by combining BM25 keyword search with dense vector embeddings using Reciprocal Rank Fusion (RRF) and cross-encoder reranking.

## Why Vector Search Alone Misses Obvious Matches

Dense vector embeddings excel at capturing semantic meaning—matching *"how to speed up slow database queries"* to a guide on *B-Tree indexing* even when none of the exact words overlap.

However, pure vector search frequently fails on **exact identifiers and rare tokens**:

- Error codes (`ERR_CONNECTION_REFUSED`, `SQLSTATE 40001`, `HTTP 429`)
- Product SKUs, invoice IDs, or API version strings (`v2.4.1`)
- Specific CLI flags (`--force-with-lease`, `EXPLAIN ANALYZE`)
- Proper nouns, acronyms, and internal domain jargon

Meanwhile, classic **BM25 lexical search** nails exact keyword matches effortlessly, but misses synonyms and conceptual phrasing. **Hybrid search** runs both in parallel and fuses their ranked results.

## Comparing Retrieval Stages in a Modern RAG Pipeline

| Stage | Technique | Strengths | Typical Latency |
| --- | --- | --- | --- |
| **1a. Lexical Retrieval** | BM25 / PostgreSQL `tsvector` | Exact error codes, symbols, rare terms | `5 – 20 ms` |
| **1b. Semantic Retrieval** | Dense embeddings (`pgvector` HNSW / Qdrant) | Conceptual meaning, paraphrasing, multilingual queries | `10 – 40 ms` |
| **2. Rank Fusion** | Reciprocal Rank Fusion (RRF) | Merges incomparable score scales cleanly without tuning weights | `< 1 ms` |
| **3. Cross-Encoder Reranking** | Reranker model over top `20–50` candidates | Scores query + passage jointly for top-5 precision | `40 – 150 ms` |

## Fusing Results with Reciprocal Rank Fusion (RRF)

BM25 returns unbounded relevance scores (e.g., `14.8`), while cosine similarity returns values between `-1` and `1` (e.g., `0.81`). Naive weighted averaging breaks whenever score distributions shift.

**Reciprocal Rank Fusion (RRF)** solves this elegantly by ignoring raw scores and combining only each document's **rank position** (`1 / (k + rank)`, typically with `k = 60`):

```ts
export interface RankedCandidate {
  id: string;
}

export function reciprocalRankFusion(
  rankedLists: RankedCandidate[][],
  k = 60
): Array<{ id: string; score: number }> {
  const scores = new Map<string, number>();

  for (const list of rankedLists) {
    list.forEach((doc, index) => {
      const rank = index + 1;
      const contribution = 1 / (k + rank);
      scores.set(doc.id, (scores.get(doc.id) ?? 0) + contribution);
    });
  }

  return Array.from(scores.entries())
    .map(([id, score]) => ({ id, score }))
    .sort((a, b) => b.score - a.score);
}
```

Documents that appear near the top of **both** BM25 and vector search rise straight to the top, while strong single-signal matches (like an exact error code from BM25) still make the candidate shortlist.

## Why Reranking Is the Highest-ROI RAG Upgrade

Embedding models compress an entire 500-token chunk into a single fixed-length vector *before* seeing the user's question—inevitably losing fine-grained detail.

A **cross-encoder reranker** takes `(query, chunk)` pairs together through full self-attention and outputs a calibrated relevance score. Running a reranker over the top `30` RRF candidates and keeping only the top `5` chunks for your LLM prompt delivers two simultaneous wins:

1. **Higher answer accuracy**: Irrelevant distractors are pruned before they ever reach the LLM context window.
2. **Lower LLM cost & latency**: Passing 5 sharp chunks instead of 20 noisy chunks cuts input tokens by up to 75%.

## Practical Implementation Tips

- **Filter metadata before ranking**: Apply tenant isolation (`organization_id = $1`), permissions, and date filters inside the database query—never filter permissions *after* selecting top-k chunks.
- **Keep chunks cohesive**: Include the parent document title and section heading (`"PostgreSQL Indexing > Composite Indexes"`) at the top of every chunk so both BM25 and embeddings preserve context.
- **Measure Retrieval Recall@5 independently**: Before changing LLM prompts or upgrading to a bigger model, log whether the right source chunk actually made it into the top 5—most "LLM hallucinations" in RAG are actually retrieval failures.
