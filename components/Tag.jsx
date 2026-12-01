import Link from "next/link";

const Tag = ({ tag }) => {
  return (
    <Link
      href={`/tags/${encodeURIComponent(tag)}`}
      className="inline-block rounded-md bg-zinc-100 px-2 py-1 text-xs font-medium uppercase text-zinc-700 transition hover:bg-zinc-200 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-700"
    >
      {tag}
    </Link>
  );
};

export default Tag;
