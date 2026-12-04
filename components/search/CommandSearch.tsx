"use client";

import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { FiSearch, FiCornerDownLeft, FiFileText, FiX } from "react-icons/fi";
import type { SearchDocument } from "@/types/docs";
import { searchDocuments } from "@/lib/search/engine";

interface CommandSearchProps {
  documents: SearchDocument[];
  compact?: boolean;
}

export default function CommandSearch({
  documents,
  compact = false,
}: CommandSearchProps) {
  const router = useRouter();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const titleId = useId();
  const listboxId = useId();

  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);

  const results = useMemo(() => {
    if (!query.trim()) {
      return documents.slice(0, 6).map((doc) => ({
        doc,
        score: 0,
        matchedIn: "title" as const,
      }));
    }
    return searchDocuments(documents, query, 10);
  }, [documents, query]);

  const openModal = useCallback(() => {
    const dialog = dialogRef.current;
    if (!dialog || dialog.open) return;
    dialog.showModal();
    setActiveIndex(0);
    requestAnimationFrame(() => inputRef.current?.focus());
  }, []);

  const closeModal = useCallback(() => {
    const dialog = dialogRef.current;
    if (!dialog || !dialog.open) return;
    dialog.close();
  }, []);

  const handleSelect = useCallback(
    (href: string) => {
      closeModal();
      setQuery("");
      router.push(href);
    },
    [closeModal, router]
  );

  // Global Cmd/Ctrl + K shortcut
  useEffect(() => {
    const handleGlobalKeyDown = (event: KeyboardEvent) => {
      if (
        (event.metaKey || event.ctrlKey) &&
        event.key.toLowerCase() === "k"
      ) {
        event.preventDefault();
        if (dialogRef.current?.open) {
          closeModal();
        } else {
          openModal();
        }
      }
    };

    document.addEventListener("keydown", handleGlobalKeyDown);
    return () => document.removeEventListener("keydown", handleGlobalKeyDown);
  }, [closeModal, openModal]);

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

    const onClose = () => {
      dialog.returnValue = "";
      setQuery("");
      setActiveIndex(0);
    };

    dialog.addEventListener("close", onClose);
    return () => dialog.removeEventListener("close", onClose);
  }, []);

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
    <>
      <button
        type="button"
        onClick={openModal}
        aria-label="Search documentation"
        className={
          compact
            ? "flex h-8 w-full flex-1 items-center gap-2 rounded-full bg-white px-3 text-sm text-zinc-500 ring-1 ring-zinc-900/10 transition hover:ring-zinc-900/20 dark:bg-white/5 dark:text-zinc-400 dark:ring-inset dark:ring-white/10 dark:hover:ring-white/20"
            : "hidden h-9 w-full max-w-md items-center gap-2 rounded-full bg-white px-3.5 text-sm text-zinc-500 ring-1 ring-zinc-900/10 transition hover:ring-zinc-900/20 dark:bg-white/5 dark:text-zinc-400 dark:ring-inset dark:ring-white/10 dark:hover:ring-white/20 lg:flex"
        }
      >
        <FiSearch className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span className="truncate">Search documentation...</span>
        {!compact && (
          <kbd className="ml-auto hidden rounded bg-zinc-100 px-1.5 py-0.5 font-sans text-2xs font-medium text-zinc-500 ring-1 ring-zinc-900/10 dark:bg-zinc-800 dark:text-zinc-400 dark:ring-white/10 sm:inline-block">
            ⌘K
          </kbd>
        )}
      </button>

      <dialog
        ref={dialogRef}
        aria-labelledby={titleId}
        {...closedByProps}
        className="command-dialog m-auto mt-[10dvh] w-[min(92dvw,38rem)] overflow-hidden rounded-xl border border-zinc-900/10 bg-white p-0 text-zinc-900 shadow-2xl backdrop:bg-zinc-950/45 backdrop:backdrop-blur-sm dark:border-white/10 dark:bg-lighterDark dark:text-zinc-100"
      >
        <h1 id={titleId} className="sr-only">
          Search documentation
        </h1>

        <div className="flex items-center gap-3 border-b border-zinc-900/10 px-4 py-3 dark:border-white/10">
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
            className="w-full bg-transparent text-sm text-zinc-900 placeholder:text-zinc-400 focus:outline-none dark:text-zinc-100 dark:placeholder:text-zinc-500"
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
              className="rounded px-1.5 py-0.5 text-2xs font-medium text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-white/10 dark:hover:text-white"
            >
              Clear
            </button>
          )}
          <button
            type="button"
            onClick={closeModal}
            aria-label="Close search"
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-white/10 dark:hover:text-white"
          >
            <FiX className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="max-h-[min(60dvh,26rem)] overflow-y-auto p-2">
          <p className="px-2.5 pb-1.5 pt-1 text-2xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
            {query.trim()
              ? `Results (${results.length})`
              : "Suggested Documentation"}
          </p>

          {results.length === 0 ? (
            <div className="px-4 py-10 text-center text-sm text-zinc-500 dark:text-zinc-400">
              No documentation found for{" "}
              <span className="font-semibold text-zinc-900 dark:text-white">
                &ldquo;{query.trim()}&rdquo;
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
                            <span className="shrink-0 rounded bg-zinc-900/5 px-1.5 py-0.5 text-2xs text-zinc-500 dark:bg-white/10 dark:text-zinc-400">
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

        <div className="flex items-center justify-between border-t border-zinc-900/10 px-4 py-2 text-2xs text-zinc-500 dark:border-white/10 dark:text-zinc-400">
          <span className="flex items-center gap-3">
            <span>↑↓ Navigate</span>
            <span>↵ Open</span>
            <span>Esc Close</span>
          </span>
          <span>{documents.length} docs indexed</span>
        </div>
      </dialog>
    </>
  );
}
