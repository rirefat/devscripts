import Link from "next/link";
import { FiClock, FiEdit3, FiCalendar } from "react-icons/fi";
import type { DocDetail, DocPaginationLinks } from "@/types/docs";
import { getEditDocUrl, siteConfig } from "@/config/site";
import Breadcrumbs, { type BreadcrumbItem } from "./Breadcrumbs";
import CodeBlockEnhancer from "./CodeBlockEnhancer";
import DocPagination from "./DocPagination";
import Feedback from "./Feedback";
import TableOfContents from "./TableOfContents";
import Tag from "./Tag";

interface DocArticleProps {
  doc: DocDetail;
  parentDoc?: { id: string; title: string; href: string } | null;
  pagination: DocPaginationLinks;
}

export default function DocArticle({
  doc,
  parentDoc,
  pagination,
}: DocArticleProps) {
  const breadcrumbs: BreadcrumbItem[] = [{ label: "Docs", href: "/docs" }];
  if (parentDoc) {
    breadcrumbs.push({ label: parentDoc.title, href: parentDoc.href });
  }
  breadcrumbs.push({ label: doc.title });

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "TechArticle",
    headline: doc.title,
    description: doc.excerpt || siteConfig.description,
    url: `${siteConfig.url}${doc.href}`,
    ...(doc.date ? { datePublished: doc.date } : {}),
    ...(doc.author
      ? { author: { "@type": "Person", name: doc.author } }
      : {}),
    publisher: {
      "@type": "Organization",
      name: siteConfig.name,
    },
  };

  return (
    <div className="mx-auto max-w-6xl px-2 sm:px-4 lg:px-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <div className="flex items-start gap-12">
        <div className="min-w-0 flex-1">
          <Breadcrumbs items={breadcrumbs} />

          <article className="prose dark:prose-invert max-w-none">
            <header className="not-prose mb-8 border-b border-zinc-900/10 pb-6 dark:border-white/10">
              {doc.category && (
                <Link
                  href={`/categories/${encodeURIComponent(doc.category.toLowerCase())}`}
                  className="mb-2 inline-block text-xs font-semibold uppercase tracking-wider text-emerald-600 transition hover:text-emerald-500 dark:text-emerald-400"
                >
                  {doc.category}
                </Link>
              )}

              <h1 className="text-3xl font-extrabold tracking-tight text-zinc-900 dark:text-white sm:text-4xl">
                {doc.title}
              </h1>

              <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-zinc-600 dark:text-zinc-400">
                {doc.date && (
                  <span className="inline-flex items-center gap-1.5">
                    <FiCalendar className="h-3.5 w-3.5" aria-hidden="true" />
                    <time dateTime={doc.date}>{doc.date}</time>
                  </span>
                )}

                <span className="inline-flex items-center gap-1.5">
                  <FiClock className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{doc.readingTimeMinutes} min read</span>
                </span>

                {doc.author && (
                  <span>
                    By{" "}
                    <Link
                      href={`/authors/${encodeURIComponent(doc.author)}`}
                      className="font-medium text-emerald-600 hover:underline dark:text-emerald-400"
                    >
                      {doc.author}
                    </Link>
                  </span>
                )}
              </div>

              {doc.tags.length > 0 && (
                <div className="mt-4 flex flex-wrap gap-2">
                  {doc.tags.map((tag) => (
                    <Tag key={tag} tag={tag} />
                  ))}
                </div>
              )}
            </header>

            <CodeBlockEnhancer html={doc.contentHTML} />
          </article>

          <div className="mt-12 flex flex-col items-start justify-between gap-4 border-t border-zinc-900/10 pt-6 dark:border-white/10 sm:flex-row sm:items-center">
            <Feedback docId={doc.id} />
            <a
              href={getEditDocUrl(doc.relativePath)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-500 transition hover:text-emerald-600 dark:text-zinc-400 dark:hover:text-emerald-400"
            >
              <FiEdit3 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Edit this page on GitHub</span>
            </a>
          </div>

          <DocPagination pagination={pagination} />
        </div>

        <TableOfContents headings={doc.headings} />
      </div>
    </div>
  );
}
