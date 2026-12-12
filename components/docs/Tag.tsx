import Link from "next/link";

interface TagProps {
  tag: string;
}

export default function Tag({ tag }: TagProps) {
  return (
    <Link
      prefetch={false}
      href={`/tags/${encodeURIComponent(tag.toLowerCase())}`}
      className="inline-flex items-center rounded-md bg-zinc-100 px-2.5 py-1 text-xs font-medium text-zinc-700 ring-1 ring-inset ring-zinc-900/5 transition hover:bg-emerald-50 hover:text-emerald-700 hover:ring-emerald-600/20 dark:bg-zinc-800/80 dark:text-zinc-300 dark:ring-white/10 dark:hover:bg-emerald-500/15 dark:hover:text-emerald-300 sm:py-0.5"
    >
      #{tag}
    </Link>
  );
}
