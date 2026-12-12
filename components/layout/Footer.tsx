import Link from "next/link";
import { siteConfig } from "@/config/site";

export default function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="mx-auto max-w-6xl pb-[max(3rem,env(safe-area-inset-bottom))] pt-8 [contain:layout_style]">
      <div className="flex flex-col items-center justify-between gap-4 border-t border-zinc-900/10 pt-8 text-center dark:border-white/10 sm:flex-row sm:text-left">
        <p className="text-xs text-zinc-600 dark:text-zinc-400">
          © {year} {siteConfig.name}. All rights reserved.
        </p>

        <nav
          aria-label="Footer"
          className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs text-zinc-600 dark:text-zinc-400 sm:justify-end"
        >
          <Link
            href="/docs"
            prefetch={false}
            className="py-1.5 transition hover:text-zinc-900 dark:hover:text-white sm:py-0"
          >
            Documentation
          </Link>
          <Link
            href="/docs/contribution-guidelines"
            prefetch={false}
            className="py-1.5 transition hover:text-zinc-900 dark:hover:text-white sm:py-0"
          >
            Contribute
          </Link>
          <Link
            href={siteConfig.github.repoUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="py-1.5 transition hover:text-zinc-900 dark:hover:text-white sm:py-0"
          >
            GitHub
          </Link>
        </nav>
      </div>
    </footer>
  );
}
