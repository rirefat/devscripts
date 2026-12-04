import { z } from "zod";
import type { DocFrontmatter } from "@/types/docs";

export const VALID_DOC_ID_REGEX = /^[a-zA-Z0-9_-]+$/;

const nullableStringSchema = z
  .union([z.string(), z.null()])
  .optional()
  .transform((val) => {
    if (typeof val !== "string") return null;
    const trimmed = val.trim();
    return trimmed.length > 0 ? trimmed : null;
  });

const dateSchema = z
  .union([z.string(), z.date(), z.null()])
  .optional()
  .transform((val) => {
    if (!val) return null;
    if (val instanceof Date) {
      return Number.isNaN(val.getTime()) ? null : val.toISOString().slice(0, 10);
    }
    const trimmed = val.trim();
    return trimmed.length > 0 ? trimmed : null;
  });

export const docFrontmatterSchema = z.object({
  title: z.string().trim().min(1, "Frontmatter 'title' must be a non-empty string"),
  date: dateSchema,
  parent: nullableStringSchema,
  order: z
    .union([z.number(), z.string(), z.null()])
    .optional()
    .transform((val) => {
      if (typeof val === "number" && Number.isFinite(val)) return val;
      if (typeof val === "string" && val.trim() !== "") {
        const parsed = Number(val);
        if (Number.isFinite(parsed)) return parsed;
      }
      return Number.MAX_SAFE_INTEGER;
    }),
  author: nullableStringSchema,
  category: nullableStringSchema,
  section: nullableStringSchema,
  tags: z
    .union([z.array(z.string()), z.null()])
    .optional()
    .transform((val) => {
      if (!Array.isArray(val)) return [];
      const seen = new Set<string>();
      const cleaned: string[] = [];
      for (const item of val) {
        const trimmed = item.trim();
        const key = trimmed.toLowerCase();
        if (trimmed && !seen.has(key)) {
          seen.add(key);
          cleaned.push(trimmed);
        }
      }
      return cleaned;
    }),
});

export function parseDocFrontmatter(
  rawData: Record<string, unknown>,
  sourceLabel: string
): DocFrontmatter {
  const result = docFrontmatterSchema.safeParse(rawData);
  if (!result.success) {
    const details = result.error.issues
      .map((issue) => `${issue.path.join(".") || "frontmatter"}: ${issue.message}`)
      .join("; ");
    throw new Error(`Invalid frontmatter in "${sourceLabel}": ${details}`);
  }
  return result.data;
}
