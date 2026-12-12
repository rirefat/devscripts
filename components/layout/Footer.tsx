import Link from "next/link";
import { siteConfig } from "@/config/site";

export default function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="mx-auto max-w-5xl pb-12 pt-8 [contain:layout_style]">
      <div className="flex flex-col items-center justify-between gap-4 border-t border-zinc-900/10 pt-8 dark:border-white/10 sm:flex-row">
        <p className="text-xs text-zinc-600 dark:text-zinc-400">
          © {year} {siteConfig.name}. All rights reserved.
        </p>

        <nav
          aria-label="Footer"
          className="flex flex-wrap items-center gap-5 text-xs text-zinc-600 dark:text-zinc-400"
        >
          <Link
            href="/docs"
            prefetch={false}
            className="transition hover:text-zinc-900 dark:hover:text-white"
          >
            Documentation
          </Link>
          <Link
            href="/docs/contribution-guidelines"
            prefetch={false}
            className="transition hover:text-zinc-900 dark:hover:text-white"
          >
            Contribute
          </Link>
          <Link
            href={siteConfig.github.repoUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="transition hover:text-zinc-900 dark:hover:text-white"
          >
            GitHub
          </Link>
        </nav>
      </div>
    </footer>
  );
}
