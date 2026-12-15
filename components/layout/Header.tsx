"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { FiSearch } from "react-icons/fi";
import type { SidebarSection } from "@/types/docs";
import { siteConfig } from "@/config/site";
import Logo from "./Logo";
import Sidebar from "./Sidebar";
import ThemeToggle from "./ThemeToggle";

const loadSearchDialog = () =>
  import("@/components/search/CommandSearchDialog");

const CommandSearchDialog = dynamic(loadSearchDialog, { ssr: false });

interface HeaderProps {
  sidebarSections: SidebarSection[];
}

export default function Header({ sidebarSections }: HeaderProps) {
  const [showDropdown, setShowDropdown] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchMounted, setSearchMounted] = useState(false);
  const headerRef = useRef<HTMLElement>(null);
  const prefetchedSearchRef = useRef(false);
  const pathName = usePathname();
  const router = useRouter();

  const warmSearch = useCallback(() => {
    if (prefetchedSearchRef.current) return;
    prefetchedSearchRef.current = true;
    void loadSearchDialog();
  }, []);

  const openSearch = useCallback(() => {
    setSearchMounted(true);
    setSearchOpen(true);
  }, []);

  const closeSearch = useCallback(() => {
    setSearchOpen(false);
  }, []);

  // Zero-re-render scroll elevation via data attribute on <header>
  useEffect(() => {
    const header = headerRef.current;
    if (!header) return;

    let scrolled = window.scrollY > 8;
    header.dataset.scrolled = scrolled ? "true" : "false";

    const onScroll = () => {
      const next = window.scrollY > 8;
      if (next !== scrolled) {
        scrolled = next;
        header.dataset.scrolled = next ? "true" : "false";
      }
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const handleGlobalKeyDown = (event: KeyboardEvent) => {
      if (
        (event.metaKey || event.ctrlKey) &&
        event.key.toLowerCase() === "k"
      ) {
        event.preventDefault();
        setSearchMounted(true);
        setSearchOpen((prev) => !prev);
      }
    };

    document.addEventListener("keydown", handleGlobalKeyDown);
    return () => document.removeEventListener("keydown", handleGlobalKeyDown);
  }, []);

  const isNavItemActive = (href: string, matchPrefix?: string) => {
    if (href === "/") return pathName === "/";
    if (href === "/docs") {
      return (
        pathName === "/docs" ||
        (pathName.startsWith("/docs/") &&
          pathName !== "/docs/frontend-resources" &&
          pathName !== "/docs/contribution-guidelines")
      );
    }
    return (
      pathName === href ||
      (matchPrefix ? pathName.startsWith(matchPrefix) : false)
    );
  };

  return (
    <>
      <header
        ref={headerRef}
        data-scrolled="false"
        className="site-header fixed inset-x-0 top-0 z-40 border-b border-zinc-900/[0.07] bg-white/75 backdrop-blur-xl transition-[background-color,border-color,box-shadow] duration-300 dark:border-white/[0.08] dark:bg-dark/75"
      >
        {/* Subtle top ambient emerald gradient hairline */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-[1.5px] bg-gradient-to-r from-transparent via-emerald-500/60 to-transparent opacity-80 dark:via-emerald-400/35"
        />

        <div className="flex h-14 items-center justify-between gap-2 px-3 sm:gap-3 sm:px-5 lg:px-6">
          {/* Left: Brand Logo (Desktop) & Mobile Controls */}
          <div className="flex min-w-0 flex-1 items-center gap-1.5 sm:gap-3 lg:flex-initial">
            <button
              type="button"
              onClick={() => setShowDropdown((prev) => !prev)}
              aria-label="Toggle navigation"
              aria-expanded={showDropdown}
              aria-controls="mobile-sidebar"
              data-open={showDropdown ? "true" : "false"}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-zinc-900/[0.08] bg-zinc-100/70 text-zinc-700 transition-[background-color,border-color,color,box-shadow] duration-300 hover:bg-zinc-200/70 hover:text-zinc-950 data-[open=true]:border-emerald-500/30 data-[open=true]:bg-emerald-500/10 data-[open=true]:text-emerald-700 data-[open=true]:shadow-[0_0_0_4px_rgb(16_185_129/0.08)] dark:border-white/[0.08] dark:bg-white/[0.05] dark:text-zinc-300 dark:hover:bg-white/10 dark:hover:text-white dark:data-[open=true]:border-emerald-400/30 dark:data-[open=true]:bg-emerald-400/10 dark:data-[open=true]:text-emerald-300 dark:data-[open=true]:shadow-[0_0_0_4px_rgb(52_211_153/0.08)] lg:hidden"
            >
              <span
                aria-hidden="true"
                className="menu-morph"
                data-open={showDropdown ? "true" : "false"}
              >
                <span />
                <span />
                <span />
              </span>
            </button>

            <Logo compact />

            <div className="hidden lg:flex lg:w-48 lg:shrink-0 lg:items-center xl:w-52 2xl:w-64">
              <Logo />
            </div>

            <button
              type="button"
              onClick={openSearch}
              onMouseEnter={warmSearch}
              onFocus={warmSearch}
              aria-label="Search documentation"
              className="flex h-10 min-w-0 flex-1 items-center gap-2 rounded-full border border-zinc-900/[0.08] bg-zinc-100/70 px-3 text-sm text-zinc-500 transition hover:border-emerald-500/30 hover:bg-white dark:border-white/[0.08] dark:bg-white/[0.05] dark:text-zinc-400 dark:hover:border-emerald-400/30 dark:hover:bg-white/[0.08] sm:max-w-xs sm:px-3.5 lg:hidden"
            >
              <FiSearch className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span className="truncate text-xs sm:hidden">Search...</span>
              <span className="hidden truncate text-xs sm:inline">
                Quick search...
              </span>
            </button>
          </div>

          {/* Center: Modern Floating Segmented Navigation Dock (Desktop) */}
          <nav
            aria-label="Primary"
            className="hidden min-w-0 items-center justify-center lg:flex"
          >
            <ul
              role="list"
              className="flex items-center gap-0.5 rounded-full border border-zinc-900/[0.08] bg-zinc-100/70 p-1 shadow-[inset_0_1px_0_rgba(255,255,255,0.6)] dark:border-white/[0.08] dark:bg-white/[0.04] dark:shadow-none"
            >
              {siteConfig.mainNav.map((item) => {
                const active = isNavItemActive(item.href, item.matchPrefix);

                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      prefetch={false}
                      onMouseEnter={() => router.prefetch(item.href)}
                      onFocus={() => router.prefetch(item.href)}
                      aria-current={active ? "page" : undefined}
                      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-[13px] transition-all duration-200 xl:px-3.5 xl:text-sm ${
                        active
                          ? "bg-white font-semibold text-emerald-700 shadow-sm ring-1 ring-zinc-900/[0.06] dark:bg-white/[0.09] dark:text-emerald-300 dark:ring-white/10"
                          : "font-medium text-zinc-600 hover:bg-white/60 hover:text-zinc-950 dark:text-slate-300 dark:hover:bg-white/[0.06] dark:hover:text-slate-100"
                      }`}
                    >
                      {active && (
                        <span
                          aria-hidden="true"
                          className="h-1.5 w-1.5 rounded-full bg-emerald-500 shadow-[0_0_6px_rgba(16,185,129,0.75)]"
                        />
                      )}
                      <span>{item.label}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>

          {/* Right: Spotlight Search + Unified Action Capsule */}
          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={openSearch}
              onMouseEnter={warmSearch}
              onFocus={warmSearch}
              aria-label="Search documentation"
              className="group hidden h-9 items-center gap-2 rounded-full border border-zinc-900/[0.09] bg-zinc-100/70 px-3 text-xs text-zinc-500 transition-all hover:border-emerald-500/35 hover:bg-white hover:text-zinc-800 hover:shadow-sm dark:border-white/[0.09] dark:bg-white/[0.04] dark:text-zinc-400 dark:hover:border-emerald-400/35 dark:hover:bg-white/[0.08] dark:hover:text-zinc-200 lg:flex xl:w-52 2xl:w-60"
            >
              <FiSearch
                className="h-3.5 w-3.5 shrink-0 transition-colors group-hover:text-emerald-600 dark:group-hover:text-emerald-400"
                aria-hidden="true"
              />
              <span className="hidden truncate xl:inline">Quick search...</span>
              <span className="ml-auto flex shrink-0 items-center gap-0.5">
                <kbd className="rounded bg-white px-1.5 py-0.5 font-sans text-[10px] font-semibold text-zinc-500 shadow-[0_1px_0_rgba(15,23,42,0.08)] ring-1 ring-zinc-900/10 dark:bg-zinc-800 dark:text-zinc-400 dark:ring-white/10">
                  ⌘K
                </kbd>
              </span>
            </button>

            <div className="flex items-center gap-0.5 rounded-full border border-zinc-900/[0.08] bg-zinc-100/70 p-0.5 dark:border-white/[0.08] dark:bg-white/[0.04]">
              <ThemeToggle />
              <div
                aria-hidden="true"
                className="h-4 w-px bg-zinc-900/10 dark:bg-white/10"
              />
              <Link
                href={siteConfig.github.repoUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`${siteConfig.name} on GitHub`}
                className="flex h-9 w-9 items-center justify-center rounded-full text-zinc-700 transition hover:bg-white hover:text-zinc-950 hover:shadow-sm dark:text-zinc-300 dark:hover:bg-white/10 dark:hover:text-white lg:h-8 lg:w-8"
              >
                <svg
                  aria-hidden="true"
                  viewBox="0 0 24 24"
                  fill="currentColor"
                  className="h-[18px] w-[18px]"
                >
                  <path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0 1 12 6.844a9.59 9.59 0 0 1 2.504.337c1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.02 10.02 0 0 0 22 12.017C22 6.484 17.522 2 12 2Z" />
                </svg>
              </Link>
            </div>
          </div>
        </div>
      </header>

      {/* Lazy-mounted single Command Palette instance */}
      {searchMounted && (
        <CommandSearchDialog open={searchOpen} onClose={closeSearch} />
      )}

      {/* Categorized Documentation Sidebar & Mobile Drawer */}
      <Sidebar
        sections={sidebarSections}
        showDropdown={showDropdown}
        setShowDropdown={setShowDropdown}
      />
    </>
  );
}
