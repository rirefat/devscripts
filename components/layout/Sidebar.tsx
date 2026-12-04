"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
import type { NavItem } from "@/types/docs";

interface SidebarProps {
  navTree: NavItem[];
  showDropdown: boolean;
  setShowDropdown: (open: boolean) => void;
}

export default function Sidebar({
  navTree,
  showDropdown,
  setShowDropdown,
}: SidebarProps) {
  const pathName = usePathname();

  useEffect(() => {
    if (!showDropdown) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setShowDropdown(false);
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [showDropdown, setShowDropdown]);

  const isActive = (href: string) => pathName === href;
  const closeDropdown = () => setShowDropdown(false);

  return (
    <nav
      id="mobile-sidebar"
      aria-label="Documentation"
      className={`${showDropdown ? "block" : "hidden"} lg:mt-8 lg:block`}
    >
      {showDropdown && (
        <div
          className="fixed inset-0 top-14 z-40 bg-zinc-950/30 backdrop-blur-sm lg:hidden dark:bg-black/50"
          aria-hidden="true"
          onClick={closeDropdown}
        />
      )}

      <div
        className={
          showDropdown
            ? "fixed left-4 top-16 z-50 max-h-[calc(100dvh-5rem)] w-72 max-w-[calc(100dvw-2rem)] overflow-y-auto rounded-xl bg-white py-4 pl-3 pr-5 shadow-xl ring-1 ring-zinc-900/10 dark:bg-lighterDark dark:ring-white/10 lg:static lg:max-h-none lg:w-auto lg:overflow-visible lg:rounded-none lg:bg-transparent lg:p-0 lg:shadow-none lg:ring-0 lg:dark:bg-transparent"
            : ""
        }
      >
        <div className="mb-4 border-b border-zinc-900/5 pb-3 dark:border-white/5">
          <Link
            href="/docs"
            aria-current={isActive("/docs") ? "page" : undefined}
            onClick={closeDropdown}
            className={`block rounded-md px-2.5 py-1.5 text-xs font-semibold uppercase tracking-wider transition ${
              isActive("/docs")
                ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                : "text-zinc-500 hover:bg-zinc-900/5 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-white/5 dark:hover:text-white"
            }`}
          >
            All Documentation
          </Link>
        </div>

        <div className="relative pl-2">
          <div
            aria-hidden="true"
            className="absolute inset-y-0 left-2 w-px bg-zinc-900/10 dark:bg-white/10"
          />
          <ul role="list" className="space-y-1 border-l border-transparent">
            {navTree.map((rootNode) => {
              const rootActive = isActive(rootNode.href);
              const hasActiveChild = rootNode.children.some((child) =>
                isActive(child.href)
              );

              return (
                <li key={rootNode.id} className="relative">
                  {rootActive && (
                    <div
                      aria-hidden="true"
                      className="absolute left-0 top-1.5 h-5 w-0.5 rounded-full bg-emerald-500"
                    />
                  )}
                  <Link
                    aria-current={rootActive ? "page" : undefined}
                    onClick={closeDropdown}
                    className={`flex items-center justify-between gap-2 py-1.5 pl-4 pr-3 text-sm transition ${
                      rootActive
                        ? "font-semibold text-emerald-600 dark:text-emerald-400"
                        : hasActiveChild
                          ? "font-medium text-zinc-950 dark:text-white"
                          : "text-zinc-800 hover:text-emerald-600 dark:text-zinc-200 dark:hover:text-emerald-400"
                    }`}
                    href={rootNode.href}
                  >
                    <span className="truncate" title={rootNode.title}>
                      {rootNode.title}
                    </span>
                    {rootNode.children.length > 0 && (
                      <span className="shrink-0 text-2xs text-zinc-400 dark:text-zinc-500">
                        {rootNode.children.length}
                      </span>
                    )}
                  </Link>

                  {rootNode.children.length > 0 && (
                    <ul role="list" className="mt-0.5 space-y-0.5">
                      {rootNode.children.map((subRoot) => {
                        const subActive = isActive(subRoot.href);

                        return (
                          <li key={subRoot.id} className="relative">
                            {subActive && (
                              <div
                                aria-hidden="true"
                                className="absolute left-0 top-1.5 h-5 w-0.5 rounded-full bg-emerald-500"
                              />
                            )}
                            <Link
                              aria-current={subActive ? "page" : undefined}
                              onClick={closeDropdown}
                              className={`flex items-start gap-2 py-1 pl-7 pr-3 text-sm transition ${
                                subActive
                                  ? "font-semibold text-emerald-600 dark:text-emerald-400"
                                  : "text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white"
                              }`}
                              href={subRoot.href}
                            >
                              <span
                                aria-hidden="true"
                                className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-current opacity-50"
                              />
                              <span title={subRoot.title}>{subRoot.title}</span>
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
