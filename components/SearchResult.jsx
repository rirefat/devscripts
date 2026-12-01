import Link from "next/link";

const SearchResult = ({ results, term, closeSearchResult }) => {
  return (
    <div className="absolute left-0 top-12 z-[999] max-h-80 w-full overflow-y-auto rounded-md bg-white p-4 shadow-lg ring-1 ring-zinc-900/10 dark:bg-lighterDark dark:text-zinc-200 dark:ring-white/10">
      <p className="text-sm font-light text-zinc-600 dark:text-zinc-400">
        Showing results for
        <span className="px-2 font-semibold text-emerald-700 dark:text-emerald-400">
          {term}:
        </span>
      </p>
      <ul
        role="list"
        className="divide-y divide-gray-100 dark:divide-zinc-800 [&>*]:py-2"
      >
        {results.map((result) => {
          const href = result.parent
            ? `/docs/${result.parent}/${result.id}`
            : `/docs/${result.id}`;

          return (
            <li key={result.id}>
              <Link
                className="block text-sm text-zinc-900 transition-all hover:text-emerald-600 dark:text-zinc-100 dark:hover:text-emerald-400"
                href={href}
                onClick={closeSearchResult}
              >
                {result.title}
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
};

export default SearchResult;
