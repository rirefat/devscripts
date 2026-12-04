import { remark } from "remark";
import remarkGfm from "remark-gfm";
import remarkRehype from "remark-rehype";
import rehypeSlug from "rehype-slug";
import rehypeHighlight from "rehype-highlight";
import rehypeStringify from "rehype-stringify";
import type { TocHeading } from "@/types/docs";

interface HastNode {
  type?: string;
  tagName?: string;
  value?: string;
  properties?: Record<string, unknown>;
  children?: HastNode[];
}

function getHastText(node: HastNode): string {
  if (node.type === "text" && typeof node.value === "string") {
    return node.value;
  }
  if (Array.isArray(node.children)) {
    return node.children.map(getHastText).join("");
  }
  return "";
}

function createTocCollectorPlugin(headings: TocHeading[]) {
  return function collectHeadings() {
    return (tree: HastNode) => {
      const visit = (node: HastNode) => {
        if (
          node.type === "element" &&
          (node.tagName === "h2" || node.tagName === "h3")
        ) {
          const id =
            typeof node.properties?.id === "string" ? node.properties.id : "";
          const text = getHastText(node).trim();

          if (id && text) {
            node.properties = {
              ...node.properties,
              tabIndex: -1,
            };

            if (text.toLowerCase() !== "table of contents") {
              headings.push({
                id,
                text,
                level: node.tagName === "h2" ? 2 : 3,
              });
            }
          }
        }

        if (Array.isArray(node.children)) {
          for (const child of node.children) {
            visit(child);
          }
        }
      };

      visit(tree);
    };
  };
}

export interface RenderedMarkdown {
  html: string;
  headings: TocHeading[];
}

export async function renderMarkdown(markdown: string): Promise<RenderedMarkdown> {
  const headings: TocHeading[] = [];

  const file = await remark()
    .use(remarkGfm)
    .use(remarkRehype)
    .use(rehypeSlug)
    .use(createTocCollectorPlugin(headings))
    .use(rehypeHighlight, { detect: false, ignoreMissing: true })
    .use(rehypeStringify)
    .process(markdown);

  return {
    html: String(file),
    headings,
  };
}

export function extractPlainText(markdown: string): string {
  return markdown
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/`[^`]*`/g, " ")
    .replace(/!\[[^\]]*\]\([^)]+\)/g, " ")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/[*_~>-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function extractHeadingTexts(markdown: string): string[] {
  const withoutCode = markdown.replace(/```[\s\S]*?```/g, "");
  const headings: string[] = [];
  const regex = /^#{2,3}\s+(.+)$/gm;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(withoutCode)) !== null) {
    const clean = match[1]
      .replace(/`([^`]+)`/g, "$1")
      .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
      .replace(/[*_~]/g, "")
      .trim();
    if (clean && clean.toLowerCase() !== "table of contents") {
      headings.push(clean);
    }
  }

  return headings;
}

export function computeReadingMetrics(markdown: string): {
  wordCount: number;
  readingTimeMinutes: number;
  excerpt: string;
} {
  const plainText = extractPlainText(markdown);
  const words = plainText ? plainText.split(/\s+/).filter(Boolean) : [];
  const wordCount = words.length;
  const readingTimeMinutes = Math.max(1, Math.ceil(wordCount / 200));

  const maxLength = 160;
  let excerpt = plainText;
  if (excerpt.length > maxLength) {
    const sliced = excerpt.slice(0, maxLength);
    const lastSpace = sliced.lastIndexOf(" ");
    excerpt = `${(lastSpace > 80 ? sliced.slice(0, lastSpace) : sliced).trim()}…`;
  }

  return { wordCount, readingTimeMinutes, excerpt };
}
