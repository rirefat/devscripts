---
title: 'RAG Document Chunking Strategies and Ingestion Pipelines Explained'
date: '2026-12-30'
parent: null
order: 20
author: 'Rafiul Refat'
category: 'AI'
section: 'AI'
tags: ['ai', 'rag', 'chunking', 'embeddings', 'llm', 'data-pipelines']
---

Design high-accuracy RAG document ingestion pipelines by choosing the right chunking strategy—recursive, structure-aware, contextual headers, and incremental re-indexing.

## Why Chunking Makes or Breaks RAG Quality

When a Retrieval-Augmented Generation (RAG) assistant gives vague or hallucinated answers, engineers often blame the LLM—when the real culprit happened upstream during **document chunking**.

- **Chunks too small (e.g., 80 tokens)**: Lose surrounding context (a chunk saying *"Set it to 300 seconds"* without mentioning *which* timeout or config file).
- **Chunks too large (e.g., 2,000 tokens)**: Dilute embedding vectors across five unrelated topics, lowering vector search precision and bloating prompt token bills.

## Comparing the Five Main Chunking Strategies

| Strategy | How It Splits Text | Best For | Trade-Off |
| --- | --- | --- | --- |
| **Fixed-Size + Overlap** | Splits every `N` tokens with `10%–15%` sliding overlap | Unstructured plain text transcripts | Can slice tables, lists, or code blocks right in half |
| **Recursive Character / Paragraph** | Tries `\n\n`, then `\n`, then sentences, then spaces | General prose & articles (strong default) | Still unaware of Markdown/HTML heading hierarchy |
| **Structure-Aware (Markdown / AST)** | Splits cleanly on `##` / `###` sections, keeping code blocks & tables intact | Technical docs, codebases, HTML pages | Requires slight splitting fallback for unusually long sections |
| **Parent–Child (Small-to-Big)** | Indexes small 200-token child chunks, returns the surrounding 800-token parent section to the LLM | High retrieval precision + rich generation context | Stores parent IDs alongside child vectors |
| **Contextual Retrieval** | Prepends a short document + section context summary to each chunk before embedding | Financial filings, multi-product wikis, legal docs | Small one-time ingestion cost; dramatic accuracy lift |

## Structure-Aware Markdown Chunking with Context Headers

Never embed a raw orphan paragraph without its title and section breadcrumb. Prepending a lightweight header preserves domain context for both **BM25** and **vector embeddings**:

```ts
export interface DocChunk {
  chunkId: string;
  docId: string;
  headingPath: string;
  text: string;
}

export function chunkMarkdownByHeadings(
  docId: string,
  docTitle: string,
  markdown: string
): DocChunk[] {
  const sections = markdown.split(/\n(?=##\s+)/g).filter((s) => s.trim().length > 0);

  return sections.map((section, index) => {
    const firstLine = section.split("\n")[0] ?? "";
    const heading = firstLine.startsWith("## ")
      ? firstLine.replace(/^##\s+/, "").trim()
      : "Overview";

    const headingPath = `${docTitle} > ${heading}`;
    return {
      chunkId: `${docId}#${index}`,
      docId,
      headingPath,
      text: `${headingPath}\n\n${section.trim()}`,
    };
  });
}
```

## Handling Tables, PDFs, and Code Blocks Cleanly

1. **Keep code fences and tables whole**: Splitting a Markdown table across two chunks strips the column headers from chunk 2, making numbers meaningless. Either keep the entire table in one chunk or repeat the header row in every split piece.
2. **Clean noisy boilerplate before chunking**: Strip navigation bars, cookie banners, repeated PDF page footers (`"Page 4 of 22 — Confidential"`), and raw HTML chrome before embedding.
3. **Attach rich filter metadata**: Store `{ docId, tenantId, category, updatedAt, sourceUrl, contentHash }` beside every vector so you can enforce strict authorization filters and render clickable citations.

## Incremental Re-Indexing Without Re-Embedding Everything

When a knowledge base has 50,000 docs and only 12 docs changed today, never wipe and re-embed the entire index from scratch:

1. Compute a **SHA-256 `contentHash`** per source document (and per chunk).
2. Skip unchanged documents completely during sync runs.
3. When a document updates, atomically delete old chunks for `docId` (or swap via version tag) and embed only the changed chunks—cutting ingestion cost by 99% while preventing stale ghost chunks from lingering in your vector database.
