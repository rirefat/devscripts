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

function getCodeLanguage(codeNode: HastNode): string {
  const className = codeNode.properties?.className;
  const classes = Array.isArray(className)
    ? className.map(String)
    : typeof className === "string"
      ? className.split(/\s+/)
      : [];

  const langClass = classes.find((cls) => cls.startsWith("language-"));
  return langClass ? langClass.replace("language-", "") : "code";
}

function rehypeDocsEnhancements() {
  return (tree: HastNode, file: { data: Record<string, unknown> }) => {
    const headings: TocHeading[] = [];

    const visit = (node: HastNode, inTableCell = false) => {
      if (node.type === "element") {
        // 0. Keep single-token inline code in table cells (e.g. YYYY-MM-DD, scripts/validate-docs.mjs) unbroken
        if (inTableCell && node.tagName === "code") {
          const text = getHastText(node).trim();
          if (text.length > 0 && text.length <= 32 && !/\s/.test(text)) {
            const existingClasses = Array.isArray(node.properties?.className)
              ? node.properties.className
              : [];
            node.properties = {
              ...node.properties,
              className: [...existingClasses, "code-nowrap"],
            };
          }
        }

        // 1. Collect ToC headings and add tabindex="-1" for accessible anchor focus
        if (node.tagName === "h2" || node.tagName === "h3") {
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

        // 2. Inject code block toolbar at build time (zero hydration DOM mutation, zero CLS)
        if (node.tagName === "pre" && Array.isArray(node.children)) {
          const codeChild = node.children.find(
            (child) => child.type === "element" && child.tagName === "code"
          );

          if (codeChild) {
            const langLabel = getCodeLanguage(codeChild);
            const existingClasses = Array.isArray(node.properties?.className)
              ? node.properties.className
              : [];

            node.properties = {
              ...node.properties,
              className: [...existingClasses, "code-block-enhanced"],
            };

            const toolbarNode: HastNode = {
              type: "element",
              tagName: "div",
              properties: { className: ["code-block-toolbar"] },
              children: [
                {
                  type: "element",
                  tagName: "span",
                  properties: { className: ["code-block-lang"] },
                  children: [{ type: "text", value: langLabel }],
                },
                {
                  type: "element",
                  tagName: "button",
                  properties: {
                    type: "button",
                    className: ["code-block-copy"],
                    ariaLabel: `Copy ${langLabel} code`,
                  },
                  children: [{ type: "text", value: "Copy" }],
                },
              ],
            };

            node.children = [toolbarNode, ...node.children];
          }
        }
      }

      // 3. Wrap GFM tables in an accessible horizontal scroll container for mobile screens
      const isWrapper =
        node.type === "element" &&
        Array.isArray(node.properties?.className) &&
        node.properties.className.includes("table-scroll-wrapper");

      if (!isWrapper && Array.isArray(node.children)) {
        for (let i = 0; i < node.children.length; i++) {
          const child = node.children[i];
          if (child.type === "element" && child.tagName === "table") {
            node.children[i] = {
              type: "element",
              tagName: "div",
              properties: {
                className: ["table-scroll-wrapper"],
                tabIndex: 0,
                role: "region",
                ariaLabel: "Scrollable data table",
              },
              children: [child],
            };
          }
        }
      }

      const nextInTableCell =
        inTableCell ||
        (node.type === "element" &&
          (node.tagName === "td" || node.tagName === "th"));

      if (Array.isArray(node.children)) {
        for (const child of node.children) {
          visit(child, nextInTableCell);
        }
      }
    };

    visit(tree);
    file.data.headings = headings;
  };
}

// Reusable singleton unified processor (avoids reconstructing pipeline per document)
const markdownProcessor = remark()
  .use(remarkGfm)
  .use(remarkRehype)
  .use(rehypeSlug)
  .use(rehypeHighlight, { detect: false, ignoreMissing: true })
  .use(rehypeDocsEnhancements)
  .use(rehypeStringify);

export interface RenderedMarkdown {
  html: string;
  headings: TocHeading[];
}

export async function renderMarkdown(markdown: string): Promise<RenderedMarkdown> {
  const file = await markdownProcessor.process(markdown);
  const headings = Array.isArray(file.data.headings)
    ? (file.data.headings as TocHeading[])
    : [];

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
