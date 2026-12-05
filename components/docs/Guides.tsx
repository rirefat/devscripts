"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { FiArrowRight } from "react-icons/fi";
import { siteConfig } from "@/config/site";

export default function Guides() {
  const pathName = usePathname();
  const showGuides =
    pathName.startsWith("/docs/") ||
    pathName.startsWith("/authors/") ||
    pathName.startsWith("/categories/") ||
    pathName.startsWith("/tags/");

  if (!showGuides) {
    return null;
  }

  return (
    <section className="defer-below-fold mx-auto my-12 max-w-6xl sm:my-16 sm:px-2 lg:px-6">
      <h2
        id="guides"
        className="scroll-mt-24 text-lg font-semibold text-zinc-900 dark:text-white"
      >
        Featured Guides
      </h2>
      <div className="not-prose mt-4 grid grid-cols-[repeat(auto-fit,minmax(min(100%,14rem),1fr))] gap-6 border-t border-zinc-900/10 pt-8 dark:border-white/10 sm:gap-8">
        {siteConfig.featuredGuides.map((guide) => (
          <div key={guide.href} className="group flex flex-col justify-between">
            <div>
              <h3 className="text-sm font-semibold text-zinc-900 dark:text-white">
                {guide.title}
              </h3>
              <p className="mt-1.5 text-sm leading-6 text-zinc-600 dark:text-zinc-400">
                {guide.description}
              </p>
            </div>
            <p className="mt-4">
              <Link
                className="inline-flex items-center gap-1.5 text-sm font-medium text-emerald-600 transition hover:text-emerald-500 dark:text-emerald-400 dark:hover:text-emerald-300"
                href={guide.href}
              >
                <span>Read more</span>
                <FiArrowRight
                  className="h-4 w-4 transition group-hover:translate-x-0.5"
                  aria-hidden="true"
                />
              </Link>
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}
