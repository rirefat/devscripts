import type {
  DocSummary,
  TaxonomySummary,
  TaxonomyType,
} from "@/types/docs";

export function safeDecodeParam(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

export function normalizeTaxonomyKey(value: string | null | undefined): string {
  if (!value) return "";
  return safeDecodeParam(value).trim().toLowerCase();
}

export function filterDocsByTaxonomy(
  docs: DocSummary[],
  type: TaxonomyType,
  rawParam: string
): DocSummary[] {
  const target = normalizeTaxonomyKey(rawParam);
  if (!target) return [];

  switch (type) {
    case "category":
      return docs.filter(
        (doc) => normalizeTaxonomyKey(doc.category) === target
      );
    case "author":
      return docs.filter(
        (doc) => normalizeTaxonomyKey(doc.author) === target
      );
    case "tag":
      return docs.filter((doc) =>
        doc.tags.some((tag) => normalizeTaxonomyKey(tag) === target)
      );
  }
}

export function getTaxonomySummaries(
  docs: DocSummary[],
  type: TaxonomyType
): TaxonomySummary[] {
  const counts = new Map<string, { name: string; count: number }>();

  const recordValue = (value: string | null) => {
    if (!value) return;
    const key = normalizeTaxonomyKey(value);
    if (!key) return;
    const existing = counts.get(key);
    if (existing) {
      existing.count += 1;
    } else {
      counts.set(key, { name: value, count: 1 });
    }
  };

  for (const doc of docs) {
    if (type === "category") {
      recordValue(doc.category);
    } else if (type === "author") {
      recordValue(doc.author);
    } else {
      for (const tag of doc.tags) {
        recordValue(tag);
      }
    }
  }

  return Array.from(counts.entries())
    .map(([slug, data]) => ({
      name: data.name,
      slug,
      count: data.count,
    }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
}

export function resolveTaxonomyDisplayName(
  docs: DocSummary[],
  type: TaxonomyType,
  rawParam: string
): string {
  const target = normalizeTaxonomyKey(rawParam);
  const summary = getTaxonomySummaries(docs, type).find(
    (entry) => entry.slug === target
  );
  return summary?.name ?? safeDecodeParam(rawParam).trim();
}
