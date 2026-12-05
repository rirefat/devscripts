export interface DocFrontmatter {
  title: string;
  date: string | null;
  parent: string | null;
  order: number;
  author: string | null;
  category: string | null;
  section: string | null;
  tags: string[];
}

export interface TocHeading {
  id: string;
  text: string;
  level: 2 | 3;
}

export interface DocSummary extends DocFrontmatter {
  id: string;
  href: string;
  relativePath: string;
  resolvedSection: string;
  excerpt: string;
  readingTimeMinutes: number;
  wordCount: number;
}

export interface DocDetail extends DocSummary {
  contentHTML: string;
  headings: TocHeading[];
}

export interface NavItem {
  id: string;
  title: string;
  href: string;
  order: number;
  parent: string | null;
  section: string;
  author: string | null;
  category: string | null;
  tags: string[];
  children: NavItem[];
}

export interface NavSection {
  title: string;
  items: NavItem[];
}

export interface SidebarNavItem {
  id: string;
  title: string;
  href: string;
  children: Array<{ id: string; title: string; href: string }>;
}

export interface SidebarSection {
  title: string;
  items: SidebarNavItem[];
}

export interface DocPaginationLink {
  id: string;
  title: string;
  href: string;
  parentTitle: string | null;
}

export interface DocPaginationLinks {
  previous: DocPaginationLink | null;
  next: DocPaginationLink | null;
}

export interface SearchDocument {
  id: string;
  title: string;
  href: string;
  parent: string | null;
  parentTitle: string | null;
  category: string | null;
  tags: string[];
  excerpt: string;
  headings: string[];
}

export interface SearchMatch {
  doc: SearchDocument;
  score: number;
  matchedIn: "title" | "heading" | "tag" | "category" | "excerpt";
}

export type TaxonomyType = "category" | "tag" | "author";

export interface TaxonomySummary {
  name: string;
  slug: string;
  count: number;
}
