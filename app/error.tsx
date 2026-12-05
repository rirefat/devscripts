"use client";

import Image from "next/image";

interface ErrorPageProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function ErrorPage({ error, reset }: ErrorPageProps) {
  return (
    <div className="flex flex-col items-center justify-center gap-5 px-4 py-12 text-center">
      <h1 className="text-3xl font-bold text-zinc-900 dark:text-white">
        Something went wrong
      </h1>
      <p className="max-w-md text-sm text-red-700 dark:text-red-400">
        {error?.message || "An unexpected error occurred while rendering this page."}
      </p>

      <Image
        src="/warning.svg"
        width={240}
        height={240}
        loading="lazy"
        alt="Warning"
      />

      <button
        type="button"
        onClick={() => reset()}
        className="mt-4 inline-flex justify-center rounded-lg bg-slate-900 px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-700 dark:bg-emerald-500 dark:text-slate-950 dark:hover:bg-emerald-400"
      >
        Try Again
      </button>
    </div>
  );
}
