"use client";

import { useDebounce } from "@/hooks/useDebounce";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import SearchResult from "./SearchResult";
import EmptyCard from "./EmptyCard";

export default function Search({ docs, isMobile = false }) {
  const [searchResult, setSearchResult] = useState([]);
  const [term, setTerm] = useState("");
  const [settledTerm, setSettledTerm] = useState("");
  const containerRef = useRef(null);

  const doSearch = useDebounce((query) => {
    const normalized = query.trim().toLowerCase();
    if (!normalized) {
      setSearchResult([]);
      setSettledTerm("");
      return;
    }

    const found = docs.filter((doc) => {
      const titleMatch = doc.title?.toLowerCase().includes(normalized);
      const categoryMatch = doc.category?.toLowerCase().includes(normalized);
      const tagMatch =
        Array.isArray(doc.tags) &&
        doc.tags.some((tag) => tag.toLowerCase().includes(normalized));
      return titleMatch || categoryMatch || tagMatch;
    });

    setSearchResult(found);
    setSettledTerm(query.trim());
  }, 300);

  const handleChange = (event) => {
    const value = event.target.value;
    setTerm(value);
    if (!value.trim()) {
      setSearchResult([]);
      setSettledTerm("");
      return;
    }
    doSearch(value);
  };

  const clearSearch = () => {
    setTerm("");
    setSettledTerm("");
    setSearchResult([]);
  };

  useEffect(() => {
    const handlePointerDown = (event) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target)
      ) {
        setSettledTerm("");
      }
    };

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setSettledTerm("");
      }
    };

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  const showDropdown = term.trim().length > 0 && settledTerm.length > 0;

  return (
    <div
      ref={containerRef}
      role="search"
      className={
        isMobile
          ? "relative w-full max-w-md flex-1"
          : "relative hidden lg:block lg:max-w-md lg:flex-auto"
      }
    >
      <div className="flex h-8 w-full items-center gap-2 rounded-full bg-white pl-2.5 pr-3 text-sm text-zinc-500 ring-1 ring-zinc-900/10 transition focus-within:ring-2 focus-within:ring-emerald-500/60 hover:ring-zinc-900/20 dark:bg-white/5 dark:text-zinc-300 dark:ring-inset dark:ring-white/10 dark:hover:ring-white/20">
        <Image
          src="/search.svg"
          alt=""
          aria-hidden="true"
          className="h-4 w-4 shrink-0 dark:invert"
          width={20}
          height={20}
        />
        <input
          type="text"
          aria-label="Search documentation"
          placeholder="Search..."
          className="w-full min-w-0 flex-1 bg-transparent text-zinc-900 placeholder:text-zinc-400 focus:outline-none dark:text-zinc-100 dark:placeholder:text-zinc-500"
          value={term}
          onChange={handleChange}
        />
        {term.trim().length > 0 && (
          <button
            type="button"
            onClick={clearSearch}
            className="ml-auto shrink-0 rounded px-1.5 py-0.5 text-2xs font-medium text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white"
          >
            {isMobile ? "Clear" : "Clear Search"}
          </button>
        )}
      </div>

      {showDropdown &&
        (searchResult.length > 0 ? (
          <SearchResult
            results={searchResult}
            term={settledTerm}
            closeSearchResult={clearSearch}
          />
        ) : (
          <EmptyCard />
        ))}
    </div>
  );
}
