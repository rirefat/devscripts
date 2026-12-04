import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import { parseDocFrontmatter, VALID_DOC_ID_REGEX } from "../lib/content/schema.ts";

const DOCS_DIR = path.join(process.cwd(), "docs");

function walkMarkdownFiles(dir, baseDir = dir) {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...walkMarkdownFiles(fullPath, baseDir));
    } else if (entry.isFile() && entry.name.endsWith(".md")) {
      files.push(path.relative(baseDir, fullPath));
    }
  }
  return files;
}

function validateDocs() {
  const files = walkMarkdownFiles(DOCS_DIR);
  const errors = [];
  const docsById = new Map();

  for (const rel of files) {
    const normalizedRel = rel.split(path.sep).join("/");
    const id = path.basename(rel, ".md");

    if (!VALID_DOC_ID_REGEX.test(id)) {
      errors.push(`[${normalizedRel}] Invalid slug "${id}"`);
      continue;
    }

    if (docsById.has(id)) {
      errors.push(
        `[${normalizedRel}] Duplicate document id "${id}" (already defined in ${docsById.get(id).rel})`
      );
      continue;
    }

    const fullPath = path.join(DOCS_DIR, rel);
    const raw = fs.readFileSync(fullPath, "utf8");
    const parsed = matter(raw);

    let frontmatter;
    try {
      frontmatter = parseDocFrontmatter(parsed.data, normalizedRel);
    } catch (err) {
      errors.push(`[${normalizedRel}] ${err.message}`);
      continue;
    }

    const body = parsed.content.trim();
    if (body.length === 0) {
      errors.push(`[${normalizedRel}] Document body is empty`);
    }

    // Check for unclosed triple-backtick code fences
    const fenceCount = (body.match(/^```/gm) || []).length;
    if (fenceCount % 2 !== 0) {
      errors.push(
        `[${normalizedRel}] Unclosed code fence detected (${fenceCount} fence markers)`
      );
    }

    // Check for duplicate top-level H1 headings outside code blocks
    const bodyWithoutCode = body.replace(/```[\s\S]*?```/g, "");
    if (/^#\s+/m.test(bodyWithoutCode)) {
      errors.push(
        `[${normalizedRel}] Contains top-level "# " heading; use "## " since the page renders frontmatter title as <h1>`
      );
    }

    docsById.set(id, { rel: normalizedRel, frontmatter });
  }

  // Validate parent references
  for (const [id, entry] of docsById.entries()) {
    const { parent } = entry.frontmatter;
    if (parent) {
      const parentEntry = docsById.get(parent);
      if (!parentEntry) {
        errors.push(
          `[${entry.rel}] References unknown parent "${parent}"`
        );
      } else if (parentEntry.frontmatter.parent) {
        errors.push(
          `[${entry.rel}] Parent "${parent}" is itself a child document (max depth is 2)`
        );
      }
    }
  }

  if (errors.length > 0) {
    console.error(`Documentation validation failed with ${errors.length} error(s):`);
    for (const error of errors) {
      console.error(`  - ${error}`);
    }
    process.exit(1);
  }

  console.log(`Validated ${docsById.size} documentation files successfully.`);
}

validateDocs();
