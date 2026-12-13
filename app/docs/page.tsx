import type { Metadata } from "next";
import Link from "next/link";
import { FiArrowRight, FiClock } from "react-icons/fi";
import { getAllDocs, getNavSections } from "@/lib/content/repository";
import { getTaxonomySummaries } from "@/lib/content/taxonomy";
import Tag from "@/components/docs/Tag";

export const dynamic = "force-static";

export const metadata: Metadata = {
  title: "Documentation Catalog",
  description:
    "Browse all programming tutorials, references, categories, and tags in DevScripts.",
  alternates: { canonical: "/docs" },
};

export default function DocsIndexPage() {
  const navSections = getNavSections();
  const allDocs = getAllDocs();
  const docsById = new Map(allDocs.map((doc) => [doc.id, doc]));
  const categories = getTaxonomySummaries(allDocs, "category");
  const tags = getTaxonomySummaries(allDocs, "tag");

  return (
    <div className="mx-auto max-w-5xl space-y-10 sm:space-y-12 lg:px-2">
      <header className="border-b border-zinc-900/10 pb-6 dark:border-white/10">
        <p className="text-xs font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
          Knowledge Base
        </p>
        <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-zinc-900 dark:text-slate-200 sm:text-4xl">
          All Documentation
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-zinc-600 dark:text-zinc-400">
          Explore {allDocs.length} curated developer guides organized by
          section, category, and tag. Press{" "}
          <kbd className="rounded bg-zinc-100 px-1.5 py-0.5 text-2xs font-medium dark:bg-zinc-800">
            ⌘K
          </kbd>{" "}
          anytime to search.
        </p>
      </header>

      {/* Categories Strip */}
      {categories.length > 0 && (
        <section>
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
            Categories
          </h2>
          <div className="tag-list gap-2">
            {categories.map((cat) => (
              <Link
                key={cat.slug}
                href={`/categories/${encodeURIComponent(cat.slug)}`}
                prefetch={false}
                className="inline-flex items-center gap-2 rounded-full border border-zinc-900/10 bg-white/80 px-3.5 py-2 text-xs font-medium capitalize text-zinc-800 transition hover:border-emerald-500/40 hover:text-emerald-600 dark:border-white/10 dark:bg-lighterDark/60 dark:text-zinc-200 dark:hover:border-emerald-400/40 dark:hover:text-emerald-400 sm:py-1.5"
              >
                <span>{cat.name}</span>
                <span className="rounded-full bg-zinc-100 px-1.5 py-0.5 text-2xs text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400">
                  {cat.count}
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Categorized Sections */}
      <div className="space-y-10">
        {navSections.map((section, sectionIndex) => (
          <section
            key={section.title}
            className={`space-y-4${sectionIndex > 0 ? " defer-section" : ""}`}
          >
            <h2 className="border-b border-zinc-900/10 pb-2 text-sm font-semibold uppercase tracking-wider text-zinc-700 dark:border-white/10 dark:text-zinc-300">
              {section.title}
            </h2>

            <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,18rem),1fr))] gap-5 sm:gap-6">
              {section.items.map((topic) => {
                const summary = docsById.get(topic.id);
                return (
                  <div
                    key={topic.id}
                    className="contain-card flex flex-col justify-between rounded-2xl border border-zinc-900/10 bg-white/80 p-4 shadow-sm dark:border-white/10 dark:bg-lighterDark/60 sm:p-6"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-3">
                        <h3 className="min-w-0 break-words text-lg font-bold text-zinc-900 dark:text-slate-200">
                          <Link
                            href={topic.href}
                            prefetch={false}
                            className="transition hover:text-emerald-600 dark:hover:text-emerald-400"
                          >
                            {topic.title}
                          </Link>
                        </h3>
                        {summary && (
                          <span className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap text-2xs text-zinc-500 dark:text-zinc-400">
                            <FiClock className="h-3 w-3" aria-hidden="true" />
                            {summary.readingTimeMinutes} min
                          </span>
                        )}
                      </div>

                      {summary?.excerpt && (
                        <p className="mt-2 line-clamp-2 text-sm leading-6 text-zinc-600 dark:text-zinc-400">
                          {summary.excerpt}
                        </p>
                      )}

                      {topic.children.length > 0 && (
                        <ul className="mt-4 space-y-1.5 border-t border-zinc-900/5 pt-4 dark:border-white/5">
                          {topic.children.map((child) => {
                            const childSummary = docsById.get(child.id);
                            return (
                              <li
                                key={child.id}
                                className="flex items-center justify-between gap-3 text-sm"
                              >
                                <Link
                                  href={child.href}
                                  prefetch={false}
                                  className="min-w-0 truncate py-1 text-zinc-700 transition hover:text-emerald-600 dark:text-zinc-300 dark:hover:text-emerald-400 sm:py-0.5"
                                >
                                  • {child.title}
                                </Link>
                                {childSummary && (
                                  <span className="shrink-0 whitespace-nowrap text-2xs text-zinc-400 dark:text-zinc-500">
                                    {childSummary.readingTimeMinutes} min
                                  </span>
                                )}
                              </li>
                            );
                          })}
                        </ul>
                      )}
                    </div>

                    <div className="mt-5 pt-2">
                      <Link
                        href={topic.href}
                        prefetch={false}
                        className="inline-flex items-center gap-1 py-1 text-xs font-semibold text-emerald-600 hover:text-emerald-500 dark:text-emerald-400 sm:py-0"
                      >
                        <span>Read {topic.title}</span>
                        <FiArrowRight
                          className="h-3.5 w-3.5"
                          aria-hidden="true"
                        />
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        ))}
      </div>

      {/* Popular Tags */}
      {tags.length > 0 && (
        <section className="defer-below-fold">
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
            Popular Tags
          </h2>
          <div className="tag-list gap-2">
            {tags.map((tag) => (
              <Tag key={tag.slug} tag={tag.name} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
