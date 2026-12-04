import type { SearchDocument, SearchMatch } from "@/types/docs";

export function searchDocuments(
  documents: SearchDocument[],
  rawQuery: string,
  limit = 12
): SearchMatch[] {
  const query = rawQuery.trim().toLowerCase();
  if (!query) return [];

  const tokens = query.split(/\s+/).filter(Boolean);
  const results: SearchMatch[] = [];

  for (const doc of documents) {
    const title = doc.title.toLowerCase();
    const category = (doc.category ?? "").toLowerCase();
    const tags = doc.tags.map((t) => t.toLowerCase());
    const headings = doc.headings.map((h) => h.toLowerCase());
    const excerpt = doc.excerpt.toLowerCase();

    let score = 0;
    let bestField: SearchMatch["matchedIn"] = "excerpt";
    let bestFieldScore = 0;

    const recordScore = (
      points: number,
      field: SearchMatch["matchedIn"]
    ) => {
      score += points;
      if (points > bestFieldScore) {
        bestFieldScore = points;
        bestField = field;
      }
    };

    if (title === query) {
      recordScore(120, "title");
    } else if (title.startsWith(query)) {
      recordScore(85, "title");
    } else if (title.includes(query)) {
      recordScore(55, "title");
    }

    if (headings.some((h) => h.includes(query))) {
      recordScore(35, "heading");
    }
    if (tags.some((t) => t === query)) {
      recordScore(45, "tag");
    } else if (tags.some((t) => t.includes(query))) {
      recordScore(28, "tag");
    }
    if (category && category.includes(query)) {
      recordScore(22, "category");
    }
    if (excerpt.includes(query)) {
      recordScore(12, "excerpt");
    }

    if (tokens.length > 1) {
      let matchedTokens = 0;
      for (const token of tokens) {
        if (title.includes(token)) {
          matchedTokens += 1;
          recordScore(22, "title");
        } else if (headings.some((h) => h.includes(token))) {
          matchedTokens += 1;
          recordScore(14, "heading");
        } else if (tags.some((t) => t.includes(token))) {
          matchedTokens += 1;
          recordScore(12, "tag");
        } else if (category.includes(token)) {
          matchedTokens += 1;
          recordScore(10, "category");
        } else if (excerpt.includes(token)) {
          matchedTokens += 1;
          recordScore(6, "excerpt");
        }
      }

      if (matchedTokens === tokens.length) {
        score += 30;
      } else if (matchedTokens === 0) {
        score = 0;
      }
    }

    if (score > 0) {
      results.push({ doc, score, matchedIn: bestField });
    }
  }

  results.sort(
    (a, b) => b.score - a.score || a.doc.title.localeCompare(b.doc.title)
  );

  return results.slice(0, limit);
}
