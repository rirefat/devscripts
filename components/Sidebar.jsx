"use client";

import {
  docFilterByAuthor,
  docFilterByCategory,
  docFilterByTag,
} from "@/lib/docFilter";
import groupBy from "@/lib/groupBy";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

export default function Sidebar({ docs, showDropdown, setShowDropdown }) {
  const pathName = usePathname();
  const [rootNodes, setRootNodes] = useState([]);
  const [nonRootNodesGrouped, setNonRootNodesGrouped] = useState({});

  useEffect(() => {
    let matchedDocs = docs;

    if (pathName.startsWith("/tags/")) {
      const tag = pathName.split("/")[2];
      matchedDocs = docFilterByTag(docs, tag);
    } else if (pathName.startsWith("/authors/")) {
      const author = pathName.split("/")[2];
      matchedDocs = docFilterByAuthor(docs, author);
    } else if (pathName.startsWith("/categories/")) {
      const category = pathName.split("/")[2];
      matchedDocs = docFilterByCategory(docs, category);
    }

    const roots = matchedDocs.filter((doc) => !doc.parent);
    const nonRoots = groupBy(
      matchedDocs.filter((doc) => doc.parent),
      ({ parent }) => parent
    );

    const nonRootsKeys = Reflect.ownKeys(nonRoots);
    nonRootsKeys.forEach((key) => {
      const foundInRoots = roots.find((root) => root.id === key);
      if (!foundInRoots) {
        const foundInDocs = docs.find((doc) => doc.id === key);
        if (foundInDocs) {
          roots.push(foundInDocs);
        }
      }
    });

    roots.sort((a, b) => {
      const orderA = typeof a.order === "number" ? a.order : Number.MAX_SAFE_INTEGER;
      const orderB = typeof b.order === "number" ? b.order : Number.MAX_SAFE_INTEGER;
      return orderA - orderB;
    });

    setRootNodes([...roots]);
    setNonRootNodesGrouped({ ...nonRoots });
  }, [pathName, docs]);

  useEffect(() => {
    if (!showDropdown) return;
    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setShowDropdown(false);
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [showDropdown, setShowDropdown]);

  const isActive = (href) => pathName === href;
  const closeDropdown = () => setShowDropdown(false);

  return (
    <nav
      id="mobile-sidebar"
      aria-label="Documentation"
      className={`${showDropdown ? "block" : "hidden"} lg:my-10 lg:block`}
    >
      {showDropdown && (
        <div
          className="fixed inset-0 top-14 z-40 bg-zinc-900/20 backdrop-blur-sm lg:hidden dark:bg-black/40"
          aria-hidden="true"
          onClick={closeDropdown}
        />
      )}

      <div
        className={
          showDropdown
            ? "fixed left-4 top-16 z-50 max-h-[calc(100dvh-5rem)] w-72 max-w-[calc(100dvw-2rem)] overflow-y-auto rounded-lg bg-slate-50 py-4 pl-2 pr-6 shadow-lg ring-1 ring-zinc-900/10 dark:bg-lighterDark dark:ring-white/10 lg:static lg:max-h-none lg:w-auto lg:overflow-visible lg:rounded-none lg:bg-transparent lg:p-0 lg:shadow-none lg:ring-0 lg:dark:bg-transparent"
            : ""
        }
      >
        <div className="relative mt-3 pl-2">
          <div className="absolute inset-y-0 left-2 w-px bg-zinc-900/10 dark:bg-white/10"></div>
          <ul role="list" className="border-l border-transparent">
            {rootNodes.map((rootNode) => {
              const rootHref = `/docs/${rootNode.id}`;
              const rootActive = isActive(rootHref);

              return (
                <li key={rootNode.id} className="relative">
                  {rootActive && (
                    <div
                      aria-hidden="true"
                      className="absolute left-0 top-1 h-5 w-0.5 rounded-full bg-emerald-500"
                    ></div>
                  )}
                  <Link
                    aria-current={rootActive ? "page" : undefined}
                    onClick={closeDropdown}
                    className={`flex justify-between gap-2 py-1 pl-4 pr-3 text-sm transition ${
                      rootActive
                        ? "font-bold text-emerald-600 dark:text-emerald-400"
                        : "text-zinc-900 hover:text-emerald-600 dark:text-white dark:hover:text-emerald-400"
                    }`}
                    href={rootHref}
                  >
                    <span className="truncate" title={rootNode.title}>
                      {rootNode.title}
                    </span>
                  </Link>
                  {nonRootNodesGrouped[rootNode.id] && (
                    <ul role="list" className="border-l border-transparent">
                      {nonRootNodesGrouped[rootNode.id].map((subRoot) => {
                        const subHref = `/docs/${rootNode.id}/${subRoot.id}`;
                        const subActive = isActive(subHref);

                        return (
                          <li key={subRoot.id} className="relative">
                            {subActive && (
                              <div
                                aria-hidden="true"
                                className="absolute left-0 top-1 h-5 w-0.5 rounded-full bg-emerald-500"
                              ></div>
                            )}
                            <Link
                              aria-current={subActive ? "page" : undefined}
                              onClick={closeDropdown}
                              className={`flex justify-between gap-2 py-1 pl-7 pr-3 text-sm transition ${
                                subActive
                                  ? "font-bold text-emerald-600 dark:text-emerald-400"
                                  : "text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white"
                              }`}
                              href={subHref}
                            >
                              <span title={subRoot.title}>
                                ● {subRoot.title}
                              </span>
                            </Link>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </nav>
  );
}
