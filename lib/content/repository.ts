import fs from "fs";
import path from "path";
import matter from "gray-matter";
import { cache } from "react";
import { SIDEBAR_SECTION_ORDER } from "@/config/site";
import type {
  DocDetail,
  DocPaginationLink,
  DocPaginationLinks,
  DocSummary,
  NavItem,
  NavSection,
  SearchDocument,
  SidebarSection,
} from "@/types/docs";
import { parseDocFrontmatter, VALID_DOC_ID_REGEX } from "./schema";
import {
  computeReadingMetrics,
  extractHeadingTexts,
  renderMarkdown,
} from "./markdown";

const DOCS_DIRECTORY = path.join(process.cwd(), "docs");

interface IndexedDocRecord {
  summary: DocSummary;
  fullPath: string;
  rawContent: string;
  headingTexts: string[];
}

interface ContentIndex {
  records: IndexedDocRecord[];
  byId: Map<string, IndexedDocRecord>;
}

let prodCache: ContentIndex | null = null;
const prodDocDetailCache = new Map<string, DocDetail>();
let prodNavSectionsCache: NavSection[] | null = null;
let prodSearchIndexCache: SearchDocument[] | null = null;

function walkMarkdownFiles(dir: string, baseDir = dir): string[] {
  if (!fs.existsSync(dir)) return [];

  const entries = fs.readdirSync(dir, { withFileTypes: true });
  const files: string[] = [];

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

export function buildDocumentHref(id: string, parent: string | null): string {
  return parent ? `/docs/${parent}/${id}` : `/docs/${id}`;
}

export function resolveSectionName(
  section: string | null,
  category: string | null
): string {
  if (section) return section;

  const normalizedCategory = (category ?? "").trim().toLowerCase();
  if (!normalizedCategory) return "General";

  if (
    normalizedCategory === "frontend" ||
    normalizedCategory === "javascript" ||
    normalizedCategory === "web development"
  ) {
    return "Frontend";
  }
  if (normalizedCategory === "backend") {
    return "Backend";
  }
  if (
    normalizedCategory === "databases" ||
    normalizedCategory === "database"
  ) {
    return "Databases";
  }
  if (
    normalizedCategory === "system design" ||
    normalizedCategory === "architecture"
  ) {
    return "System Design";
  }
  if (normalizedCategory === "ai") {
    return "AI";
  }
  if (
    normalizedCategory === "devops" ||
    normalizedCategory === "cloud" ||
    normalizedCategory === "devops & cloud"
  ) {
    return "DevOps & Cloud";
  }
  if (normalizedCategory === "security") {
    return "Security";
  }
  if (
    normalizedCategory === "testing" ||
    normalizedCategory === "qa" ||
    normalizedCategory === "testing & qa"
  ) {
    return "Testing & QA";
  }
  if (
    normalizedCategory.includes("tool") ||
    normalizedCategory.includes("resource")
  ) {
    return "Tools & Resources";
  }

  return category!.replace(/\b\w/g, (ch) => ch.toUpperCase());
}

function loadContentIndexUncached(): ContentIndex {
  const relativeFiles = walkMarkdownFiles(DOCS_DIRECTORY);
  const records: IndexedDocRecord[] = [];
  const byId = new Map<string, IndexedDocRecord>();

  for (const relativePath of relativeFiles) {
    const normalizedRel = relativePath.split(path.sep).join("/");
    const id = path.basename(relativePath, ".md");

    if (!VALID_DOC_ID_REGEX.test(id)) {
      throw new Error(`Invalid document slug "${id}" from file "${normalizedRel}"`);
    }

    if (byId.has(id)) {
      throw new Error(
        `Duplicate document id "${id}" found in "${normalizedRel}" and "${byId.get(id)?.summary.relativePath}"`
      );
    }

    const fullPath = path.join(DOCS_DIRECTORY, relativePath);
    const fileContents = fs.readFileSync(fullPath, "utf8");
    const parsed = matter(fileContents);
    const frontmatter = parseDocFrontmatter(parsed.data, normalizedRel);
    const metrics = computeReadingMetrics(parsed.content);
    const headingTexts = extractHeadingTexts(parsed.content);

    const summary: DocSummary = {
      id,
      href: buildDocumentHref(id, frontmatter.parent),
      relativePath: normalizedRel,
      resolvedSection: resolveSectionName(
        frontmatter.section,
        frontmatter.category
      ),
      ...frontmatter,
      ...metrics,
    };

    const record: IndexedDocRecord = {
      summary,
      fullPath,
      rawContent: parsed.content,
      headingTexts,
    };

    records.push(record);
    byId.set(id, record);
  }

  records.sort((a, b) => {
    if (a.summary.order !== b.summary.order) {
      return a.summary.order - b.summary.order;
    }
    return a.summary.title.localeCompare(b.summary.title);
  });

  return { records, byId };
}

const getContentIndex = cache((): ContentIndex => {
  if (process.env.NODE_ENV === "production" && prodCache) {
    return prodCache;
  }

  const index = loadContentIndexUncached();
  if (process.env.NODE_ENV === "production") {
    prodCache = index;
  }
  return index;
});

export const getAllDocs = cache((): DocSummary[] => {
  return getContentIndex().records.map((record) => record.summary);
});

export const getDocSummaryById = cache((id: string): DocSummary | null => {
  if (!id || !VALID_DOC_ID_REGEX.test(id)) return null;
  return getContentIndex().byId.get(id)?.summary ?? null;
});

export const getDocById = cache(async (id: string): Promise<DocDetail | null> => {
  if (!id || !VALID_DOC_ID_REGEX.test(id)) return null;

  if (process.env.NODE_ENV === "production") {
    const cached = prodDocDetailCache.get(id);
    if (cached) return cached;
  }

  const record = getContentIndex().byId.get(id);
  if (!record) return null;

  const { html, headings } = await renderMarkdown(record.rawContent);

  const detail: DocDetail = {
    ...record.summary,
    contentHTML: html,
    headings,
  };

  if (process.env.NODE_ENV === "production") {
    prodDocDetailCache.set(id, detail);
  }

  return detail;
});

export const getNavTree = cache((): NavItem[] => {
  const docs = getAllDocs();
  const childrenByParent = new Map<string, NavItem[]>();

  for (const doc of docs) {
    if (doc.parent) {
      const list = childrenByParent.get(doc.parent) ?? [];
      list.push({
        id: doc.id,
        title: doc.title,
        href: doc.href,
        order: doc.order,
        parent: doc.parent,
        section: doc.resolvedSection,
        author: doc.author,
        category: doc.category,
        tags: doc.tags,
        children: [],
      });
      childrenByParent.set(doc.parent, list);
    }
  }

  for (const list of childrenByParent.values()) {
    list.sort((a, b) => a.order - b.order || a.title.localeCompare(b.title));
  }

  const roots: NavItem[] = docs
    .filter((doc) => !doc.parent)
    .map((doc) => ({
      id: doc.id,
      title: doc.title,
      href: doc.href,
      order: doc.order,
      parent: null,
      section: doc.resolvedSection,
      author: doc.author,
      category: doc.category,
      tags: doc.tags,
      children: childrenByParent.get(doc.id) ?? [],
    }));

  roots.sort((a, b) => a.order - b.order || a.title.localeCompare(b.title));
  return roots;
});

export const getNavSections = cache((): NavSection[] => {
  if (process.env.NODE_ENV === "production" && prodNavSectionsCache) {
    return prodNavSectionsCache;
  }

  const roots = getNavTree();
  const grouped = new Map<string, NavItem[]>();

  for (const item of roots) {
    const list = grouped.get(item.section) ?? [];
    list.push(item);
    grouped.set(item.section, list);
  }

  const orderedRank = new Map<string, number>(
    SIDEBAR_SECTION_ORDER.map((name, idx) => [name.toLowerCase(), idx])
  );

  const sections = Array.from(grouped.entries())
    .map(([title, items]) => ({
      title,
      items: items.sort(
        (a, b) => a.order - b.order || a.title.localeCompare(b.title)
      ),
    }))
    .sort((a, b) => {
      const rankA = orderedRank.get(a.title.toLowerCase()) ?? Number.MAX_SAFE_INTEGER;
      const rankB = orderedRank.get(b.title.toLowerCase()) ?? Number.MAX_SAFE_INTEGER;
      if (rankA !== rankB) return rankA - rankB;
      return a.title.localeCompare(b.title);
    });

  if (process.env.NODE_ENV === "production") {
    prodNavSectionsCache = sections;
  }

  return sections;
});

export const getSidebarSections = cache((): SidebarSection[] => {
  return getNavSections().map((section) => ({
    title: section.title,
    items: section.items.map((item) => ({
      id: item.id,
      title: item.title,
      href: item.href,
      children: item.children.map((child) => ({
        id: child.id,
        title: child.title,
        href: child.href,
      })),
    })),
  }));
});

export const getOrderedDocList = cache((): DocPaginationLink[] => {
  const sections = getNavSections();
  const ordered: DocPaginationLink[] = [];

  for (const section of sections) {
    for (const root of section.items) {
      ordered.push({
        id: root.id,
        title: root.title,
        href: root.href,
        parentTitle: null,
      });
      for (const child of root.children) {
        ordered.push({
          id: child.id,
          title: child.title,
          href: child.href,
          parentTitle: root.title,
        });
      }
    }
  }

  return ordered;
});

export const getDocPagination = cache((id: string): DocPaginationLinks => {
  const ordered = getOrderedDocList();
  const index = ordered.findIndex((item) => item.id === id);

  if (index === -1) {
    return { previous: null, next: null };
  }

  return {
    previous: index > 0 ? ordered[index - 1] : null,
    next: index < ordered.length - 1 ? ordered[index + 1] : null,
  };
});

export const getSearchIndex = cache((): SearchDocument[] => {
  if (process.env.NODE_ENV === "production" && prodSearchIndexCache) {
    return prodSearchIndexCache;
  }

  const { records, byId } = getContentIndex();

  const index = records.map((record) => {
    const parentTitle = record.summary.parent
      ? byId.get(record.summary.parent)?.summary.title ?? null
      : null;

    return {
      id: record.summary.id,
      title: record.summary.title,
      href: record.summary.href,
      parent: record.summary.parent,
      parentTitle,
      category: record.summary.category,
      tags: record.summary.tags,
      excerpt: record.summary.excerpt,
      headings: record.headingTexts,
    };
  });

  if (process.env.NODE_ENV === "production") {
    prodSearchIndexCache = index;
  }

  return index;
});

export const getDocStats = cache(() => {
  const docs = getAllDocs();
  const rootCount = docs.filter((doc) => !doc.parent).length;
  const categories = new Set(
    docs.map((doc) => doc.category?.toLowerCase()).filter(Boolean)
  );
  const tags = new Set(
    docs.flatMap((doc) => doc.tags.map((tag) => tag.toLowerCase()))
  );

  return {
    totalDocs: docs.length,
    totalTopics: rootCount,
    totalCategories: categories.size,
    totalTags: tags.size,
  };
});
