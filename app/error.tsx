"use client";

import Image from "next/image";

interface ErrorPageProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function ErrorPage({ error, reset }: ErrorPageProps) {
  return (
    <div className="flex flex-col items-center justify-center gap-5 py-10 text-center sm:py-12">
      <h1 className="text-2xl font-bold text-zinc-900 dark:text-slate-200 sm:text-3xl">
        Something went wrong
      </h1>
      <p className="max-w-md break-words text-sm text-red-700 dark:text-red-400">
        {error?.message || "An unexpected error occurred while rendering this page."}
      </p>

      <Image
        src="/warning.svg"
        width={240}
        height={240}
        loading="lazy"
        alt="Warning"
        className="h-auto w-40 max-w-full sm:w-56"
      />

      <button
        type="button"
        onClick={() => reset()}
        className="mt-2 inline-flex w-full justify-center rounded-lg bg-slate-900 px-6 py-3 text-sm font-semibold text-white transition hover:bg-slate-700 dark:bg-emerald-400/85 dark:text-slate-950 dark:hover:bg-emerald-300/90 sm:w-auto sm:py-2.5"
      >
        Try Again
      </button>
    </div>
  );
}
