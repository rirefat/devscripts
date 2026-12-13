import Image from "next/image";
import Link from "next/link";
import { FiArrowRight, FiBookOpen, FiLayers, FiTag } from "react-icons/fi";
import { siteConfig } from "@/config/site";
import { getDocStats, getNavTree } from "@/lib/content/repository";

export const dynamic = "force-static";

export default function HomePage() {
  const navTree = getNavTree();
  const stats = getDocStats();
  const featuredTopics = navTree.filter(
    (item) => item.id !== "introduction" && item.id !== "contribution-guidelines"
  );

  return (
    <div className="mx-auto max-w-6xl space-y-12 sm:space-y-16 lg:px-2">
      {/* Hero Section */}
      <section className="grid grid-cols-1 items-center gap-8 sm:gap-10 xl:grid-cols-12 xl:gap-10">
        <div className="flex min-w-0 flex-col justify-center xl:col-span-5">
          <span className="inline-flex w-fit items-center rounded-full bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-600/20 dark:bg-emerald-400/10 dark:text-emerald-300 dark:ring-emerald-400/20">
            {siteConfig.tagline}
          </span>

          <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-slate-900 dark:text-slate-200 sm:text-5xl xl:text-5xl 2xl:text-6xl">
            {siteConfig.name}
          </h1>

          <p className="mt-4 text-sm leading-6 text-slate-700 dark:text-slate-300 sm:mt-5 sm:text-base sm:leading-7 lg:text-lg lg:leading-8">
            {siteConfig.description}
          </p>

          <div className="mt-6 flex flex-col gap-3 sm:mt-8 sm:flex-row sm:flex-wrap">
            <Link
              href="/docs/introduction"
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-slate-900 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-slate-700 dark:bg-emerald-400/85 dark:text-slate-950 dark:hover:bg-emerald-300/90 sm:w-auto"
            >
              <span>Get Started</span>
              <FiArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              href="/docs"
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-zinc-900/15 bg-white/70 px-5 py-3 text-sm font-semibold text-zinc-900 transition hover:bg-zinc-100 dark:border-white/10 dark:bg-white/[0.04] dark:text-slate-200 dark:hover:bg-white/[0.08] sm:w-auto"
            >
              <span>Browse All Docs</span>
            </Link>
          </div>
        </div>

        <div className="relative flex justify-center xl:col-span-7 xl:justify-end">
          <Image
            src="/banner.png"
            alt={`${siteConfig.name} developer documentation preview`}
            width={1600}
            height={1280}
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 600px, 630px"
            priority
            fetchPriority="high"
            className="aspect-[853/682] w-full max-w-[630px] rounded-2xl bg-slate-200 shadow-xl shadow-black/5 ring-1 ring-slate-900/5 transition dark:bg-lighterDark dark:brightness-[0.85] dark:contrast-[0.95] dark:saturate-[0.92] dark:ring-white/10"
          />
        </div>
      </section>

      {/* Metrics Bar */}
      <section
        aria-label="Documentation overview"
        className="grid grid-cols-1 gap-4 sm:grid-cols-3"
      >
        <div className="flex items-center gap-3 rounded-2xl border border-zinc-900/10 bg-white/70 p-4 dark:border-white/10 dark:bg-lighterDark/60 lg:flex-col lg:items-start lg:gap-2.5 xl:flex-row xl:items-center xl:gap-4 xl:p-5">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
            <FiBookOpen className="h-5 w-5" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <p className="text-2xl font-bold text-zinc-900 dark:text-slate-200">
              {stats.totalDocs}
            </p>
            <p className="text-xs text-zinc-600 dark:text-zinc-400">
              Published Guides & Notes
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 rounded-2xl border border-zinc-900/10 bg-white/70 p-4 dark:border-white/10 dark:bg-lighterDark/60 lg:flex-col lg:items-start lg:gap-2.5 xl:flex-row xl:items-center xl:gap-4 xl:p-5">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
            <FiLayers className="h-5 w-5" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <p className="text-2xl font-bold text-zinc-900 dark:text-slate-200">
              {stats.totalTopics}
            </p>
            <p className="text-xs text-zinc-600 dark:text-zinc-400">
              Core Learning Tracks
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 rounded-2xl border border-zinc-900/10 bg-white/70 p-4 dark:border-white/10 dark:bg-lighterDark/60 lg:flex-col lg:items-start lg:gap-2.5 xl:flex-row xl:items-center xl:gap-4 xl:p-5">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
            <FiTag className="h-5 w-5" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <p className="text-2xl font-bold text-zinc-900 dark:text-slate-200">
              {stats.totalTags}
            </p>
            <p className="text-xs text-zinc-600 dark:text-zinc-400">
              Indexed Topics & Tags
            </p>
          </div>
        </div>
      </section>

      {/* Explore Topics */}
      <section className="defer-section">
        <div className="mb-6 flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <h2 className="text-xl font-bold tracking-tight text-zinc-900 dark:text-slate-200 sm:text-2xl">
              Explore Documentation Tracks
            </h2>
            <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
              Jump directly into a core web technology or curated reference guide.
            </p>
          </div>
          <Link
            href="/docs"
            prefetch={false}
            className="inline-flex shrink-0 items-center gap-1 text-sm font-medium text-emerald-600 hover:text-emerald-500 dark:text-emerald-400"
          >
            <span>View catalog</span>
            <FiArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,17rem),1fr))] gap-4 sm:gap-5">
          {featuredTopics.map((topic) => (
            <div
              key={topic.id}
              className="contain-card group flex flex-col justify-between rounded-2xl border border-zinc-900/10 bg-white/80 p-5 shadow-sm transition hover:border-emerald-500/40 hover:shadow-md dark:border-white/10 dark:bg-lighterDark/60 dark:hover:border-emerald-400/40"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <h3 className="min-w-0 break-words text-base font-semibold text-zinc-900 transition group-hover:text-emerald-600 dark:text-slate-200 dark:group-hover:text-emerald-300">
                    <Link href={topic.href} prefetch={false}>
                      {topic.title}
                    </Link>
                  </h3>
                  {topic.children.length > 0 && (
                    <span className="shrink-0 whitespace-nowrap rounded-full bg-zinc-100 px-2 py-0.5 text-2xs font-medium text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">
                      {topic.children.length}{" "}
                      {topic.children.length === 1 ? "guide" : "guides"}
                    </span>
                  )}
                </div>

                {topic.children.length > 0 && (
                  <ul className="mt-3 space-y-1 border-t border-zinc-900/5 pt-3 dark:border-white/5">
                    {topic.children.slice(0, 3).map((child) => (
                      <li key={child.id}>
                        <Link
                          href={child.href}
                          prefetch={false}
                          className="block truncate py-1 text-xs text-zinc-600 transition hover:text-emerald-600 dark:text-zinc-400 dark:hover:text-emerald-400 sm:py-0.5"
                        >
                          → {child.title}
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="mt-4 pt-2">
                <Link
                  href={topic.href}
                  prefetch={false}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600 transition hover:text-emerald-500 dark:text-emerald-400"
                >
                  <span>Open guide</span>
                  <FiArrowRight
                    className="h-3.5 w-3.5 transition group-hover:translate-x-0.5"
                    aria-hidden="true"
                  />
                </Link>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
