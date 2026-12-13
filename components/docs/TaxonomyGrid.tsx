import Link from "next/link";
import { FiArrowRight, FiClock, FiCalendar } from "react-icons/fi";
import type { DocSummary, TaxonomyType } from "@/types/docs";
import Breadcrumbs from "./Breadcrumbs";
import Guides from "./Guides";
import Tag from "./Tag";

interface TaxonomyGridProps {
  type: TaxonomyType;
  label: string;
  docs: DocSummary[];
}

const TYPE_HEADINGS: Record<TaxonomyType, string> = {
  category: "Category",
  tag: "Tag",
  author: "Author",
};

export default function TaxonomyGrid({
  type,
  label,
  docs,
}: TaxonomyGridProps) {
  const badge = TYPE_HEADINGS[type];

  return (
    <section className="mx-auto max-w-5xl lg:px-2">
      <Breadcrumbs
        items={[
          { label: "Docs", href: "/docs" },
          { label: `${badge}: ${label}` },
        ]}
      />

      <header className="mb-8 border-b border-zinc-900/10 pb-6 dark:border-white/10 sm:mb-10">
        <p className="text-xs font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
          {badge}
        </p>
        <h1 className="mt-2 break-words text-2xl font-extrabold tracking-tight text-zinc-900 dark:text-slate-200 sm:text-4xl">
          {label}
        </h1>
        <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
          Showing {docs.length} {docs.length === 1 ? "article" : "articles"}.
        </p>
      </header>

      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,18rem),1fr))] gap-5 sm:gap-6">
        {docs.map((doc) => (
          <article
            key={doc.id}
            className="contain-card group flex flex-col justify-between rounded-2xl border border-zinc-900/10 bg-white/80 p-4 shadow-sm transition hover:border-emerald-500/40 hover:shadow-md dark:border-white/10 dark:bg-lighterDark/60 dark:hover:border-emerald-400/40 sm:p-6"
          >
            <div>
              <div className="mb-3 flex flex-wrap items-center gap-3 text-xs text-zinc-500 dark:text-zinc-400">
                {doc.category && (
                  <span className="font-medium capitalize text-emerald-600 dark:text-emerald-400">
                    {doc.category}
                  </span>
                )}
                {doc.date && (
                  <span className="inline-flex items-center gap-1">
                    <FiCalendar className="h-3 w-3" aria-hidden="true" />
                    <time dateTime={doc.date}>{doc.date}</time>
                  </span>
                )}
                <span className="inline-flex items-center gap-1">
                  <FiClock className="h-3 w-3" aria-hidden="true" />
                  {doc.readingTimeMinutes} min read
                </span>
              </div>

              <h2 className="break-words text-lg font-bold text-zinc-900 transition group-hover:text-emerald-600 dark:text-slate-200 dark:group-hover:text-emerald-300">
                <Link href={doc.href} prefetch={false}>
                  {doc.title}
                </Link>
              </h2>

              {doc.excerpt && (
                <p className="mt-2 line-clamp-3 text-sm leading-6 text-zinc-600 dark:text-zinc-400">
                  {doc.excerpt}
                </p>
              )}
            </div>

            <div className="mt-5 flex flex-col gap-3 border-t border-zinc-900/5 pt-4 dark:border-white/5">
              {doc.tags.length > 0 && (
                <div className="tag-list gap-1.5">
                  {doc.tags.slice(0, 4).map((tag) => (
                    <Tag key={tag} tag={tag} />
                  ))}
                </div>
              )}

              <Link
                href={doc.href}
                prefetch={false}
                className="inline-flex items-center gap-1.5 py-1 text-sm font-medium text-emerald-600 transition hover:text-emerald-500 dark:text-emerald-400 dark:hover:text-emerald-300 sm:py-0"
              >
                <span>Read article</span>
                <FiArrowRight
                  className="h-4 w-4 transition group-hover:translate-x-0.5"
                  aria-hidden="true"
                />
              </Link>
            </div>
          </article>
        ))}
      </div>

      <Guides />
    </section>
  );
}
