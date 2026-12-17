---
title: 'PostgreSQL JSONB, GIN Indexes, and Full-Text Search Guide'
date: '2026-12-17'
parent: null
order: 6
author: 'Rafiul Refat'
category: 'databases'
section: 'Databases'
tags: ['databases', 'postgresql', 'jsonb', 'full-text-search', 'indexing', 'sql']
---

Unlock PostgreSQL JSONB storage, GIN indexes, and built-in full-text search so you can handle semi-structured attributes and fast ranked search without adding extra databases.

## Why Modern PostgreSQL Replaces Extra Datastores

Teams often reach prematurely for MongoDB (for flexible fields) or Elasticsearch (for search) on day one—tripling operational complexity, sync bugs, and cloud bills. PostgreSQL natively supports **binary JSON (`JSONB`)**, **Generalized Inverted Indexes (`GIN`)**, and **weighted Full-Text Search (`tsvector`)** inside ACID transactions.

## `JSON` vs. `JSONB` in PostgreSQL

Always choose **`JSONB`** unless you specifically must preserve exact raw whitespace or duplicate keys:

| Feature | `JSON` | `JSONB` |
| --- | --- | --- |
| **Storage Format** | Exact raw text string | Pre-parsed binary representation |
| **Write Speed** | Slightly faster (no parsing) | Slightly slower (parses on write) |
| **Query & Filter Speed** | Slow (reparses text every query) | Fast key lookup and containment operators |
| **GIN Index Support** | No | Yes (`@>`, `?`, `?&`, `?|`, JSONPath) |

### Indexing `JSONB` Properly with GIN

```sql
CREATE TABLE products (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name TEXT NOT NULL,
  category TEXT NOT NULL,
  attributes JSONB NOT NULL DEFAULT '{}'::jsonb
);

-- jsonb_path_ops is smaller and faster when querying with the @> containment operator
CREATE INDEX idx_products_attributes_gin
ON products USING GIN (attributes jsonb_path_ops);

-- Uses the GIN index directly
SELECT id, name, attributes->>'color' AS color
FROM products
WHERE attributes @> '{"brand": "Acme", "waterproof": true}'::jsonb;
```

**Important rule**: Use typed relational columns for core fields you join, aggregate, or sort by frequently (`price_cents`, `status`, `created_at`). Reserve `JSONB` for truly sparse, variable-shape metadata (user preferences, webhook payloads, product specifications).

## Built-In PostgreSQL Full-Text Search

Naive `WHERE title ILIKE '%postgres%'` queries cannot use a standard B-Tree index and ignore English grammar (searching `"indexing"` fails to match `"indexed"` or `"indexes"`). PostgreSQL's built-in full-text search tokenizes, stems, removes stop words, and ranks matches natively.

### Creating a Generated Weighted `tsvector` Column

Use a **`GENERATED ALWAYS AS (...) STORED`** column so PostgreSQL automatically keeps your search vector synchronized on every insert and update—zero manual triggers needed:

```sql
ALTER TABLE articles
ADD COLUMN search_vector tsvector
GENERATED ALWAYS AS (
  setweight(to_tsvector('english', coalesce(title, '')), 'A') ||
  setweight(to_tsvector('english', coalesce(summary, '')), 'B') ||
  setweight(to_tsvector('english', coalesce(body, '')), 'C')
) STORED;

CREATE INDEX idx_articles_search_gin
ON articles USING GIN (search_vector);
```

### Running Fast Ranked Queries with `websearch_to_tsquery`

`websearch_to_tsquery` safely accepts raw user input (including quoted phrases and `-excluded` terms) without throwing syntax errors on punctuation:

```sql
SELECT
  id,
  title,
  ts_rank_cd(search_vector, query) AS rank
FROM articles,
     websearch_to_tsquery('english', $1) AS query
WHERE search_vector @@ query
ORDER BY rank DESC
LIMIT 20;
```

### Handling Typos with Trigrams (`pg_trgm`)

Full-text search stems words (`"running"` → `"run"`) but does not fix typos (`"postgers"`). Enable the built-in `pg_trgm` extension for fast fuzzy prefix and typo-tolerant matching:

```sql
CREATE EXTENSION IF NOT EXISTS pg_trgm;

CREATE INDEX idx_articles_title_trgm
ON articles USING GIN (title gin_trgm_ops);

SELECT id, title, similarity(title, $1) AS score
FROM articles
WHERE title % $1
ORDER BY score DESC
LIMIT 10;
```

## When to Move Beyond PostgreSQL Search

PostgreSQL Full-Text Search + `pg_trgm` comfortably handles hundreds of thousands to several million rows with sub-20ms latency. Consider a dedicated search engine (Meilisearch, Typesense, OpenSearch) only when you need complex faceted aggregations across tens of millions of documents, custom synonym dictionaries per locale, or hybrid neural + BM25 search at massive query volume.
