"use client";

import Image from "next/image";

const Error = ({ error, reset }) => {
  return (
    <div className="flex flex-col items-center justify-center gap-5 px-4 text-center">
      <h2 className="mb-2 text-3xl font-semibold text-zinc-900 dark:text-white">
        Something went wrong!
      </h2>
      <p className="mb-4 text-red-700 dark:text-red-400">
        {error?.message || "An unexpected error occurred."}
      </p>

      <Image src="/warning.svg" width={300} height={300} alt="Warning" />

      <div className="mt-6 flex flex-wrap gap-4">
        <button
          type="button"
          onClick={() => reset()}
          className="inline-flex justify-center rounded-lg bg-slate-900 px-6 py-2 text-sm font-semibold text-white transition hover:bg-slate-700 dark:bg-emerald-500 dark:text-slate-950 dark:hover:bg-emerald-400"
        >
          <span>Try Again</span>
        </button>
      </div>
    </div>
  );
};

export default Error;
