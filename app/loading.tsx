export default function Loading() {
  return (
    <div
      role="status"
      aria-label="Loading content"
      className="mx-auto max-w-4xl animate-pulse space-y-6 px-4 py-8 sm:px-6 lg:px-8"
    >
      <div className="h-4 w-36 rounded bg-zinc-200 dark:bg-zinc-800" />
      <div className="h-10 w-3/4 rounded-lg bg-zinc-200 dark:bg-zinc-800" />
      <div className="flex gap-3">
        <div className="h-5 w-24 rounded bg-zinc-200 dark:bg-zinc-800" />
        <div className="h-5 w-20 rounded bg-zinc-200 dark:bg-zinc-800" />
      </div>
      <div className="space-y-3 pt-4">
        <div className="h-4 w-full rounded bg-zinc-200 dark:bg-zinc-800" />
        <div className="h-4 w-11/12 rounded bg-zinc-200 dark:bg-zinc-800" />
        <div className="h-4 w-4/5 rounded bg-zinc-200 dark:bg-zinc-800" />
      </div>
      <div className="h-44 w-full rounded-xl bg-zinc-200 dark:bg-zinc-800" />
    </div>
  );
}
