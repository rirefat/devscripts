---
title: 'Embeddings and Vector Databases'
date: '2026-12-05'
parent: null
order: 4
author: 'Rafiul Refat'
category: 'AI'
section: 'AI'
tags: ["ai", "embeddings", "vector databases", "semantic search"]
---

## Introduction

**Embeddings** convert text, images, or code into fixed-length numerical arrays (vectors) where geometric proximity reflects semantic meaning. Sentences with similar intent land near each other in vector space, even if they share zero exact keywords.

**Vector databases** index millions of these high-dimensional vectors so applications can perform fast Approximate Nearest Neighbor (ANN) similarity queries in milliseconds.

## Similarity Metrics Explained

Choosing the right distance function depends on how your embedding model normalizes its output vectors:

| Metric | Formula Intuition | When to Use |
| --- | --- | --- |
| **Cosine Similarity** | Measures angle between two vectors (`-1` to `1`) | Default for text embeddings; invariant to vector magnitude |
| **Dot Product (Inner Product)** | Sum of element-wise products | Equivalent to cosine when vectors are unit-normalized; faster |
| **Euclidean Distance (L2)** | Straight-line distance between points | When vector magnitude carries meaningful signal |

### Computing Cosine Similarity in JavaScript

```javascript
export function cosineSimilarity(vecA, vecB) {
  if (vecA.length !== vecB.length || vecA.length === 0) {
    throw new Error("Vectors must have the same non-zero length.");
  }

  let dot = 0;
  let normA = 0;
  let normB = 0;

  for (let i = 0; i < vecA.length; i++) {
    dot += vecA[i] * vecB[i];
    normA += vecA[i] * vecA[i];
    normB += vecB[i] * vecB[i];
  }

  const denominator = Math.sqrt(normA) * Math.sqrt(normB);
  return denominator === 0 ? 0 : dot / denominator;
}
```

## How Vector Indexes Scale (ANN Algorithms)

Exact brute-force scan (`O(N × D)`) works cleanly up to a few tens of thousands of vectors, but slows down at scale. Vector databases use Approximate Nearest Neighbor (ANN) indexes to trade a tiny fraction of recall for orders-of-magnitude speedups:

- **HNSW (Hierarchical Navigable Small World)**: Multi-layer proximity graph. Delivers very fast queries and high recall, at the cost of higher RAM usage.
- **IVFFlat / IVFPQ (Inverted File Index)**: Clusters vectors into Voronoi cells and searches only the nearest clusters. Uses less memory and pairs well with Product Quantization (PQ) compression.
- **DiskANN**: Graph index engineered for SSDs, enabling billion-scale vector search without holding everything in RAM.

## Selecting a Vector Storage Option

1. **Embedded / Existing Postgres (`pgvector`)**: Ideal when you already run PostgreSQL, need transactional consistency with relational tables, and want SQL metadata filtering (`WHERE tenant_id = $1`) with zero extra infrastructure.
2. **Dedicated Vector Databases (Qdrant, Pinecone, Weaviate, Milvus)**: Ideal for high-QPS workloads, built-in hybrid sparse+dense search, multi-tenancy, and horizontal sharding across tens of millions of vectors.

## Production Best Practices

- **Never mix embedding models** in the same index—different models inhabit completely incompatible vector spaces. Store `embedding_model` and `dimensions` as metadata so migrations are safe.
- **Use Matryoshka dimension reduction** (e.g., 768 dims instead of 3072 dims when supported) to cut storage and RAM by 4x with minimal recall loss.
- **Pre-filter metadata** (`category`, `tenantId`, `visibility`) before or during ANN traversal rather than post-filtering top-K results, which can leave you with empty result sets.

## Conclusion

Embeddings power semantic search, clustering, deduplication, and RAG retrieval. Understanding similarity metrics, ANN index tradeoffs, and metadata filtering lets you start lean with `pgvector` and scale confidently to dedicated vector infrastructure when your dataset grows.
