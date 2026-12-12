"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";

const Toaster = dynamic(
  () => import("sonner").then((mod) => mod.Toaster),
  { ssr: false }
);

type Vote = "yes" | "no" | null;

interface FeedbackProps {
  docId: string;
}

export default function Feedback({ docId }: FeedbackProps) {
  const [vote, setVote] = useState<Vote>(null);
  const [showToaster, setShowToaster] = useState(false);
  const storageKey = `devscripts:feedback:${docId}`;

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(storageKey);
      if (saved === "yes" || saved === "no") {
        setVote(saved);
      } else {
        setVote(null);
      }
    } catch {
      setVote(null);
    }
  }, [storageKey]);

  const submitVote = async (choice: Exclude<Vote, null>) => {
    setVote(choice);
    setShowToaster(true);

    try {
      window.localStorage.setItem(storageKey, choice);
    } catch {
      // Storage may be unavailable; still show confirmation toast.
    }

    const { toast } = await import("sonner");
    if (choice === "yes") {
      toast("Thanks for your feedback!", {
        duration: 2200,
        position: "top-right",
      });
    } else {
      toast("Thanks for letting us know.", {
        description: "We’ll work on improving this guide.",
        duration: 2500,
        position: "top-right",
      });
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-4">
      <p className="text-sm text-zinc-600 dark:text-zinc-400">
        {vote ? "Thanks for your feedback!" : "Was this content helpful?"}
      </p>
      <div className="inline-grid h-10 grid-cols-[1fr,1px,1fr] overflow-hidden rounded-full border border-zinc-900/10 dark:border-white/10 sm:h-8">
        <button
          type="button"
          aria-pressed={vote === "yes"}
          onClick={() => submitVote("yes")}
          className={`px-4 text-xs font-medium transition sm:px-3.5 ${
            vote === "yes"
              ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
              : "text-zinc-600 hover:bg-zinc-900/5 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-white/5 dark:hover:text-white"
          }`}
        >
          Yes
        </button>
        <div className="bg-zinc-900/10 dark:bg-white/10" aria-hidden="true" />
        <button
          type="button"
          aria-pressed={vote === "no"}
          onClick={() => submitVote("no")}
          className={`px-4 text-xs font-medium transition sm:px-3.5 ${
            vote === "no"
              ? "bg-rose-500/15 text-rose-700 dark:text-rose-300"
              : "text-zinc-600 hover:bg-zinc-900/5 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-white/5 dark:hover:text-white"
          }`}
        >
          No
        </button>
      </div>
      {showToaster && <Toaster />}
    </div>
  );
}
