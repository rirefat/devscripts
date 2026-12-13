import Link from "next/link";
import { FiArrowLeft, FiArrowRight } from "react-icons/fi";
import type { DocPaginationLinks } from "@/types/docs";

interface DocPaginationProps {
  pagination: DocPaginationLinks;
}

export default function DocPagination({ pagination }: DocPaginationProps) {
  const { previous, next } = pagination;
  if (!previous && !next) return null;

  return (
    <nav
      aria-label="Document pagination"
      className="mt-10 grid grid-cols-1 gap-3 border-t border-zinc-900/10 pt-8 dark:border-white/10 sm:mt-12 sm:grid-cols-2 sm:gap-4"
    >
      <div className={`min-w-0 ${previous ? "" : "hidden sm:block"}`}>
        {previous && (
          <Link
            href={previous.href}
            className="group flex h-full flex-col justify-between rounded-xl border border-zinc-900/10 p-4 transition hover:border-emerald-500/40 hover:bg-emerald-50/40 dark:border-white/10 dark:hover:border-emerald-400/40 dark:hover:bg-emerald-500/5"
          >
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-500 dark:text-zinc-400">
              <FiArrowLeft className="h-3.5 w-3.5 transition group-hover:-translate-x-0.5" />
              Previous
            </span>
            <span className="mt-1.5 break-words text-sm font-semibold text-zinc-900 group-hover:text-emerald-600 dark:text-slate-200 dark:group-hover:text-emerald-300">
              {previous.title}
            </span>
          </Link>
        )}
      </div>

      <div className={`min-w-0 ${next ? "" : "hidden sm:block"}`}>
        {next && (
          <Link
            href={next.href}
            className="group flex h-full flex-col items-end justify-between rounded-xl border border-zinc-900/10 p-4 text-right transition hover:border-emerald-500/40 hover:bg-emerald-50/40 dark:border-white/10 dark:hover:border-emerald-400/40 dark:hover:bg-emerald-500/5"
          >
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-500 dark:text-zinc-400">
              Next
              <FiArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-0.5" />
            </span>
            <span className="mt-1.5 break-words text-sm font-semibold text-zinc-900 group-hover:text-emerald-600 dark:text-slate-200 dark:group-hover:text-emerald-300">
              {next.title}
            </span>
          </Link>
        )}
      </div>
    </nav>
  );
}
