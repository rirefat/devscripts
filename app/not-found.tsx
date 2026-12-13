import Link from "next/link";

export default function NotFound() {
  return (
    <div className="flex flex-col items-center justify-center py-10 text-center sm:py-12">
      <div className="mb-6 sm:mb-8">
        <svg
          xmlns="http://www.w3.org/2000/svg"
          className="h-24 w-24 text-slate-900 dark:text-emerald-400 sm:h-40 sm:w-40"
          viewBox="0 0 1024 1024"
          fill="none"
          aria-hidden="true"
        >
          <path
            fill="currentColor"
            d="M512 0C229.23 0 0 229.23 0 512s229.23 512 512 512 512-229.23 512-512S794.77 0 512 0zm0 931.2C276.25 931.2 92.8 747.75 92.8 512S276.25 92.8 512 92.8 931.2 276.25 931.2 512 747.75 931.2 512 931.2z"
          />
          <path
            fill="currentColor"
            d="M684.8 409.6H451.2v102.4h-204.8V307.2h307.2V204.8h102.4v102.4h102.4v102.4H684.8V409.6zM409.6 512H307.2v102.4h102.4v204.8H204.8V614.4H102.4v-102.4h102.4V307.2h204.8V204.8h102.4v307.2H409.6zm409.6 102.4V819.2H614.4V716.8H512V614.4h204.8V512h102.4z"
          />
        </svg>
      </div>

      <h1 className="mb-3 text-2xl font-extrabold text-zinc-900 dark:text-slate-200 sm:text-4xl">
        404 — Page Not Found
      </h1>
      <p className="mb-8 max-w-md text-sm text-zinc-600 dark:text-zinc-400 sm:text-base">
        The documentation page you are looking for does not exist or has moved.
      </p>

      <div className="flex w-full max-w-xs flex-col justify-center gap-3 sm:w-auto sm:max-w-none sm:flex-row sm:flex-wrap">
        <Link
          href="/"
          className="inline-flex justify-center rounded-lg bg-slate-900 px-5 py-3 text-sm font-semibold text-white transition hover:bg-slate-700 dark:bg-emerald-400/85 dark:text-slate-950 dark:hover:bg-emerald-300/90 sm:py-2.5"
        >
          Back to Homepage
        </Link>
        <Link
          href="/docs"
          className="inline-flex justify-center rounded-lg border border-zinc-900/15 px-5 py-3 text-sm font-semibold text-zinc-900 transition hover:bg-zinc-100 dark:border-white/10 dark:text-slate-200 dark:hover:bg-white/[0.08] sm:py-2.5"
        >
          Browse All Docs
        </Link>
      </div>
    </div>
  );
}
