import test from "node:test";
import assert from "node:assert/strict";
import { parseDocFrontmatter } from "../lib/content/schema.ts";
import {
  computeReadingMetrics,
  extractHeadingTexts,
  renderMarkdown,
} from "../lib/content/markdown.ts";
import {
  filterDocsByTaxonomy,
  getTaxonomySummaries,
  normalizeTaxonomyKey,
} from "../lib/content/taxonomy.ts";
import { searchDocuments } from "../lib/search/engine.ts";

test("parseDocFrontmatter validates, normalizes Date, and deduplicates tags", () => {
  const result = parseDocFrontmatter(
    {
      title: "  Debounce Guide  ",
      date: new Date("2024-08-12T00:00:00.000Z"),
      parent: "javascript",
      order: "2",
      author: "Rafiul Refat",
      category: "web development",
      tags: ["JavaScript", "javascript", "optimization"],
    },
    "debounce.md"
  );

  assert.equal(result.title, "Debounce Guide");
  assert.equal(result.date, "2024-08-12");
  assert.equal(result.parent, "javascript");
  assert.equal(result.order, 2);
  assert.deepEqual(result.tags, ["JavaScript", "optimization"]);
});

test("parseDocFrontmatter throws on missing title", () => {
  assert.throws(
    () => parseDocFrontmatter({ title: "   " }, "bad.md"),
    /Invalid frontmatter/
  );
});

test("renderMarkdown renders GFM tables, heading IDs, tabindex, highlight spans, and ToC", async () => {
  const md = [
    "## Overview",
    "",
    "| Feature | Status |",
    "| --- | --- |",
    "| GFM | Supported |",
    "",
    "### Code Example",
    "",
    "```javascript",
    "const answer = 42;",
    "```",
  ].join("\n");

  const { html, headings } = await renderMarkdown(md);

  assert.match(html, /class="table-scroll-wrapper"/);
  assert.match(html, /<table>/);
  assert.match(html, /<h2 id="overview" tabindex="-1">Overview<\/h2>/);
  assert.match(html, /<h3 id="code-example" tabindex="-1">Code Example<\/h3>/);
  assert.match(html, /class="hljs language-javascript"/);
  assert.match(html, /class="code-block-toolbar"/);
  assert.match(html, /class="code-block-copy"/);
  assert.deepEqual(headings, [
    { id: "overview", text: "Overview", level: 2 },
    { id: "code-example", text: "Code Example", level: 3 },
  ]);
});

test("computeReadingMetrics and extractHeadingTexts produce accurate summaries", () => {
  const md = "## Intro\n\n" + "word ".repeat(250) + "\n### Deep Dive\n\nDetails.";
  const metrics = computeReadingMetrics(md);
  const headings = extractHeadingTexts(md);

  assert.ok(metrics.wordCount >= 250);
  assert.equal(metrics.readingTimeMinutes, 2);
  assert.ok(metrics.excerpt.length <= 165);
  assert.deepEqual(headings, ["Intro", "Deep Dive"]);
});

test("taxonomy filtering handles URL-encoded multi-word params, case, and nulls", () => {
  const sampleDocs = [
    {
      id: "a",
      title: "CSS Tips",
      href: "/docs/css/a",
      relativePath: "a.md",
      date: "2024-08-20",
      parent: "css",
      order: 1,
      author: "Rafiul Refat",
      category: "web development",
      tags: ["css", "tips and tricks"],
      excerpt: "CSS tricks",
      readingTimeMinutes: 3,
      wordCount: 500,
    },
    {
      id: "b",
      title: "Intro",
      href: "/docs/b",
      relativePath: "b.md",
      date: null,
      parent: null,
      order: 0,
      author: null,
      category: null,
      tags: [],
      excerpt: "Welcome",
      readingTimeMinutes: 1,
      wordCount: 100,
    },
  ];

  assert.equal(normalizeTaxonomyKey("web%20development"), "web development");
  assert.equal(
    filterDocsByTaxonomy(sampleDocs, "category", "Web%20Development").length,
    1
  );
  assert.equal(
    filterDocsByTaxonomy(sampleDocs, "tag", "Tips%20And%20Tricks").length,
    1
  );
  assert.equal(
    filterDocsByTaxonomy(sampleDocs, "author", "null").length,
    0
  );

  const summaries = getTaxonomySummaries(sampleDocs, "tag");
  assert.equal(summaries.length, 2);
});

test("searchDocuments ranks exact title above excerpt and supports multi-word queries", () => {
  const docs = [
    {
      id: "debounce",
      title: "Debounce in JavaScript",
      href: "/docs/javascript/debounce",
      parent: "javascript",
      parentTitle: "JavaScript",
      category: "programming",
      tags: ["javascript", "optimization"],
      excerpt: "Limit the rate at which a function executes.",
      headings: ["How Debounce Works", "Custom Debounce Function"],
    },
    {
      id: "javascript",
      title: "JavaScript",
      href: "/docs/javascript",
      parent: null,
      parentTitle: null,
      category: "javascript",
      tags: ["programming", "javascript"],
      excerpt: "Overview of JavaScript and debounce patterns.",
      headings: ["The Birth of JavaScript"],
    },
  ];

  const exact = searchDocuments(docs, "JavaScript");
  assert.equal(exact[0].doc.id, "javascript");

  const multiToken = searchDocuments(docs, "js debounce");
  assert.equal(multiToken.length, 2);
  assert.equal(multiToken[0].doc.id, "debounce");

  assert.deepEqual(searchDocuments(docs, "   "), []);
});
