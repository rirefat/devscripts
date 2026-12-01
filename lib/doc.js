import fs from "fs";
import path from "path";
import matter from "gray-matter";
import { remark } from "remark";
import html from "remark-html";

const postsDirectory = path.join(process.cwd(), "docs");
const VALID_DOC_ID = /^[a-zA-Z0-9_-]+$/;

function slugifyHeading(text) {
  return text
    .replace(/<[^>]+>/g, "")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
}

function addHeadingIds(contentHTML) {
  const seenSlugs = new Map();

  return contentHTML.replace(
    /<h([2-6])>([\s\S]*?)<\/h\1>/g,
    (match, level, innerHTML) => {
      const baseSlug = slugifyHeading(innerHTML);
      if (!baseSlug) return match;

      const count = seenSlugs.get(baseSlug) || 0;
      seenSlugs.set(baseSlug, count + 1);
      const slug = count === 0 ? baseSlug : `${baseSlug}-${count}`;

      return `<h${level} id="${slug}">${innerHTML}</h${level}>`;
    }
  );
}

export function getDocumentUrl(doc) {
  return doc.parent ? `/docs/${doc.parent}/${doc.id}` : `/docs/${doc.id}`;
}

export function getDocuments() {
  const fileNames = fs
    .readdirSync(postsDirectory)
    .filter((filename) => filename.endsWith(".md"));

  const allDocuments = fileNames.map((filename) => {
    const id = filename.replace(/\.md$/, "");
    const fullPath = path.join(postsDirectory, filename);
    const fileContents = fs.readFileSync(fullPath, "utf8");
    const matterResult = matter(fileContents);

    return { id, ...matterResult.data };
  });

  return allDocuments.sort((a, b) => {
    const orderA = typeof a.order === "number" ? a.order : Number.MAX_SAFE_INTEGER;
    const orderB = typeof b.order === "number" ? b.order : Number.MAX_SAFE_INTEGER;
    return orderA - orderB;
  });
}

export async function getDocumentContent(id) {
  if (!id || typeof id !== "string" || !VALID_DOC_ID.test(id)) {
    return null;
  }

  const fullPath = path.resolve(postsDirectory, `${id}.md`);
  if (!fullPath.startsWith(postsDirectory + path.sep) || !fs.existsSync(fullPath)) {
    return null;
  }

  const fileContents = fs.readFileSync(fullPath, "utf8");
  const matterResult = matter(fileContents);
  const processedContent = await remark().use(html).process(matterResult.content);
  const contentHTML = addHeadingIds(processedContent.toString());

  return {
    id,
    contentHTML,
    ...matterResult.data,
  };
}
