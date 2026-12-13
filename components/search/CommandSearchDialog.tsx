"use client";

import {
  useCallback,
  useDeferredValue,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import { useRouter } from "next/navigation";
import { FiSearch, FiCornerDownLeft, FiFileText, FiX } from "react-icons/fi";
import type { SearchDocument } from "@/types/docs";
import { searchDocuments } from "@/lib/search/engine";

interface CommandSearchDialogProps {
  open: boolean;
  onClose: () => void;
}

let cachedSearchIndex: SearchDocument[] | null = null;
let inflightFetch: Promise<SearchDocument[]> | null = null;

async function fetchSearchIndex(): Promise<SearchDocument[]> {
  if (cachedSearchIndex) return cachedSearchIndex;
  if (!inflightFetch) {
    inflightFetch = fetch("/search-index.json")
      .then((res) => (res.ok ? res.json() : []))
      .then((data: SearchDocument[]) => {
        cachedSearchIndex = data;
        return data;
      })
      .catch(() => [])
      .finally(() => {
        inflightFetch = null;
      });
  }
  return inflightFetch;
}

export default function CommandSearchDialog({
  open,
  onClose,
}: CommandSearchDialogProps) {
  const router = useRouter();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const titleId = useId();
  const listboxId = useId();

  const [documents, setDocuments] = useState<SearchDocument[]>(
    () => cachedSearchIndex ?? []
  );
  const [isLoading, setIsLoading] = useState(!cachedSearchIndex);
  const [query, setQuery] = useState("");
  const deferredQuery = useDeferredValue(query);
  const [activeIndex, setActiveIndex] = useState(0);

  // Fetch static search index lazily on first open
  useEffect(() => {
    if (!open || cachedSearchIndex) return;
    let cancelled = false;
    setIsLoading(true);
    fetchSearchIndex().then((docs) => {
      if (!cancelled) {
        setDocuments(docs);
        setIsLoading(false);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [open]);

  // Synchronize React open state with native <dialog> showModal() / close()
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.showModal();
      setActiveIndex(0);
      requestAnimationFrame(() => inputRef.current?.focus());
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  // Progressive fallback for browsers lacking <dialog closedby="any">
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || "closedBy" in HTMLDialogElement.prototype) return;

    const isOutside = (event: PointerEvent) => {
      const rect = dialog.getBoundingClientRect();
      return (
        event.clientX < rect.left ||
        event.clientX > rect.right ||
        event.clientY < rect.top ||
        event.clientY > rect.bottom
      );
    };

    let pressedOutside = false;
    const onPointerDown = (event: PointerEvent) => {
      pressedOutside = isOutside(event);
    };
    const onPointerUp = (event: PointerEvent) => {
      if (pressedOutside && isOutside(event)) {
        dialog.close();
      }
      pressedOutside = false;
    };

    dialog.addEventListener("pointerdown", onPointerDown);
    dialog.addEventListener("pointerup", onPointerUp);
    return () => {
      dialog.removeEventListener("pointerdown", onPointerDown);
      dialog.removeEventListener("pointerup", onPointerUp);
    };
  }, []);

  // Reset state whenever dialog closes via Esc, backdrop, or close()
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const handleNativeClose = () => {
      dialog.returnValue = "";
      setQuery("");
      setActiveIndex(0);
      onClose();
    };

    dialog.addEventListener("close", handleNativeClose);
    return () => dialog.removeEventListener("close", handleNativeClose);
  }, [onClose]);

  const results = useMemo(() => {
    if (!deferredQuery.trim()) {
      return documents.slice(0, 6).map((doc) => ({
        doc,
        score: 0,
        matchedIn: "title" as const,
      }));
    }
    return searchDocuments(documents, deferredQuery, 10);
  }, [documents, deferredQuery]);

  const handleSelect = useCallback(
    (href: string) => {
      dialogRef.current?.close();
      router.push(href);
    },
    [router]
  );

  const handleInputKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (results.length === 0) return;

    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActiveIndex((prev) => (prev + 1) % results.length);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActiveIndex((prev) => (prev - 1 + results.length) % results.length);
    } else if (event.key === "Enter") {
      event.preventDefault();
      const selected = results[activeIndex];
      if (selected) {
        handleSelect(selected.doc.href);
      }
    }
  };

  const closedByProps = { closedby: "any" } as Record<string, string>;

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      {...closedByProps}
      className="command-dialog m-auto mt-[max(1rem,4dvh)] max-h-[90dvh] w-[min(94dvw,38rem)] overflow-hidden rounded-xl border border-zinc-900/10 bg-white p-0 text-zinc-900 shadow-2xl backdrop:bg-zinc-950/45 backdrop:backdrop-blur-sm open:flex open:flex-col dark:border-white/10 dark:bg-lighterDark dark:text-slate-200 sm:mt-[10dvh]"
    >
      <h1 id={titleId} className="sr-only">
        Search documentation
      </h1>

      <div className="flex shrink-0 items-center gap-2.5 border-b border-zinc-900/10 px-3.5 py-3 dark:border-white/10 sm:gap-3 sm:px-4">
        <FiSearch
          className="h-4 w-4 shrink-0 text-zinc-400"
          aria-hidden="true"
        />
        <input
          ref={inputRef}
          type="search"
          autoFocus
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setActiveIndex(0);
          }}
          onKeyDown={handleInputKeyDown}
          placeholder="Search guides, topics, tags..."
          aria-label="Search documentation"
          aria-controls={listboxId}
          aria-activedescendant={
            results[activeIndex]
              ? `${listboxId}-opt-${activeIndex}`
              : undefined
          }
          className="min-w-0 flex-1 bg-transparent text-base text-zinc-900 placeholder:text-zinc-400 focus:outline-none dark:text-zinc-100 dark:placeholder:text-zinc-500 sm:text-sm"
        />
        {query && (
          <button
            type="button"
            onClick={() => {
              setQuery("");
              setActiveIndex(0);
              inputRef.current?.focus();
            }}
            aria-label="Clear search query"
            className="shrink-0 rounded px-2 py-1 text-xs font-medium text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-white/10 dark:hover:text-white sm:px-1.5 sm:py-0.5 sm:text-2xs"
          >
            Clear
          </button>
        )}
        <button
          type="button"
          onClick={() => dialogRef.current?.close()}
          aria-label="Close search"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-white/10 dark:hover:text-white sm:h-7 sm:w-7"
        >
          <FiX className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      <div className="sidebar-scroller min-h-0 flex-1 overflow-y-auto p-2 sm:max-h-[min(60dvh,26rem)]">
        <p className="px-2.5 pb-1.5 pt-1 text-2xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
          {isLoading
            ? "Loading index..."
            : deferredQuery.trim()
              ? `Results (${results.length})`
              : "Suggested Documentation"}
        </p>

        {isLoading ? (
          <div className="space-y-2 p-2">
            <div className="h-10 animate-pulse rounded-lg bg-zinc-100 dark:bg-white/5" />
            <div className="h-10 animate-pulse rounded-lg bg-zinc-100 dark:bg-white/5" />
            <div className="h-10 animate-pulse rounded-lg bg-zinc-100 dark:bg-white/5" />
          </div>
        ) : results.length === 0 ? (
          <div className="break-words px-4 py-10 text-center text-sm text-zinc-500 dark:text-zinc-400">
            No documentation found for{" "}
            <span className="font-semibold text-zinc-900 dark:text-slate-200">
              &ldquo;{deferredQuery.trim()}&rdquo;
            </span>
            .
          </div>
        ) : (
          <ul id={listboxId} role="listbox" className="space-y-1">
            {results.map((match, index) => {
              const isSelected = index === activeIndex;
              return (
                <li
                  key={match.doc.id}
                  id={`${listboxId}-opt-${index}`}
                  role="option"
                  aria-selected={isSelected}
                >
                  <button
                    type="button"
                    onMouseEnter={() => setActiveIndex(index)}
                    onClick={() => handleSelect(match.doc.href)}
                    className={`flex w-full items-start gap-3 rounded-lg px-3 py-2.5 text-left transition ${
                      isSelected
                        ? "bg-emerald-500/10 text-emerald-700 dark:bg-emerald-400/15 dark:text-emerald-300"
                        : "text-zinc-700 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-white/5"
                    }`}
                  >
                    <FiFileText
                      className="mt-0.5 h-4 w-4 shrink-0 opacity-75"
                      aria-hidden="true"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="truncate text-sm font-medium">
                          {match.doc.title}
                        </span>
                        {match.doc.parentTitle && (
                          <span className="max-w-[45%] shrink-0 truncate rounded bg-zinc-900/5 px-1.5 py-0.5 text-2xs text-zinc-500 dark:bg-white/10 dark:text-zinc-400">
                            {match.doc.parentTitle}
                          </span>
                        )}
                      </div>
                      {match.doc.excerpt && (
                        <p className="mt-0.5 line-clamp-1 text-xs text-zinc-500 dark:text-zinc-400">
                          {match.doc.excerpt}
                        </p>
                      )}
                    </div>
                    {isSelected && (
                      <FiCornerDownLeft
                        className="mt-1 h-3.5 w-3.5 shrink-0 opacity-70"
                        aria-hidden="true"
                      />
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <div className="flex shrink-0 items-center justify-between border-t border-zinc-900/10 px-4 py-2 text-2xs text-zinc-500 dark:border-white/10 dark:text-zinc-400">
        <span className="hidden items-center gap-3 sm:flex">
          <span>↑↓ Navigate</span>
          <span>↵ Open</span>
          <span>Esc Close</span>
        </span>
        <span className="sm:ml-auto">{documents.length} docs indexed</span>
      </div>
    </dialog>
  );
}
