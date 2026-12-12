"use client";

import { useCallback, useEffect, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { FaGithub } from "react-icons/fa6";
import { FiMenu, FiSearch, FiX } from "react-icons/fi";
import type { SidebarSection } from "@/types/docs";
import { siteConfig } from "@/config/site";
import Logo from "./Logo";
import Sidebar from "./Sidebar";
import ThemeToggle from "./ThemeToggle";

const CommandSearchDialog = dynamic(
  () => import("@/components/search/CommandSearchDialog"),
  { ssr: false }
);

interface HeaderProps {
  sidebarSections: SidebarSection[];
}

export default function Header({ sidebarSections }: HeaderProps) {
  const [showDropdown, setShowDropdown] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchMounted, setSearchMounted] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const pathName = usePathname();

  const openSearch = useCallback(() => {
    setSearchMounted(true);
    setSearchOpen(true);
  }, []);

  const closeSearch = useCallback(() => {
    setSearchOpen(false);
  }, []);

  useEffect(() => {
    const onScroll = () => {
      setIsScrolled(window.scrollY > 8);
    };
    onScroll();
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
        className={`fixed inset-x-0 top-0 z-40 h-14 border-b backdrop-blur-xl transition-all duration-300 ${
          isScrolled
            ? "border-zinc-900/10 bg-white/90 shadow-[0_4px_20px_-4px_rgba(15,23,42,0.08)] dark:border-white/10 dark:bg-dark/90 dark:shadow-[0_4px_24px_-4px_rgba(0,0,0,0.45)]"
            : "border-zinc-900/[0.07] bg-white/75 dark:border-white/[0.08] dark:bg-dark/75"
        }`}
      >
        {/* Subtle top ambient emerald gradient hairline */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-[1.5px] bg-gradient-to-r from-transparent via-emerald-500/60 to-transparent opacity-80 dark:via-emerald-400/50"
        />

        <div className="flex h-full items-center justify-between gap-2 px-3 sm:gap-3 sm:px-5 lg:px-6">
          {/* Left: Brand Logo (Desktop) & Mobile Controls */}
          <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-3 lg:flex-initial">
            <button
              type="button"
              onClick={() => setShowDropdown((prev) => !prev)}
              aria-label="Toggle navigation"
              aria-expanded={showDropdown}
              aria-controls="mobile-sidebar"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-zinc-900/[0.08] bg-zinc-100/70 text-zinc-700 transition hover:bg-zinc-200/70 hover:text-zinc-950 dark:border-white/[0.08] dark:bg-white/[0.05] dark:text-zinc-300 dark:hover:bg-white/10 dark:hover:text-white lg:hidden"
            >
              {showDropdown ? (
                <FiX className="h-4 w-4" aria-hidden="true" />
              ) : (
                <FiMenu className="h-4 w-4" aria-hidden="true" />
              )}
            </button>

            <Logo compact />

            <div className="hidden lg:flex lg:w-40 lg:shrink-0 lg:items-center xl:w-52 2xl:w-64">
              <Logo />
            </div>

            <button
              type="button"
              onClick={openSearch}
              aria-label="Search documentation"
              className="flex h-9 min-w-0 flex-1 items-center gap-2 rounded-full border border-zinc-900/[0.08] bg-zinc-100/70 px-3.5 text-sm text-zinc-500 transition hover:border-emerald-500/30 hover:bg-white dark:border-white/[0.08] dark:bg-white/[0.05] dark:text-zinc-400 dark:hover:border-emerald-400/30 dark:hover:bg-white/[0.08] sm:max-w-xs lg:hidden"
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
                      aria-current={active ? "page" : undefined}
                      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-[13px] transition-all duration-200 xl:px-3.5 xl:text-sm ${
                        active
                          ? "bg-white font-semibold text-emerald-700 shadow-sm ring-1 ring-zinc-900/[0.06] dark:bg-zinc-800/95 dark:text-emerald-300 dark:ring-white/10"
                          : "font-medium text-zinc-600 hover:bg-white/60 hover:text-zinc-950 dark:text-zinc-300 dark:hover:bg-white/[0.06] dark:hover:text-white"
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
                className="flex h-8 w-8 items-center justify-center rounded-full text-zinc-700 transition hover:bg-white hover:text-zinc-950 hover:shadow-sm dark:text-zinc-300 dark:hover:bg-white/10 dark:hover:text-white"
              >
                <FaGithub size="1.25em" aria-hidden="true" />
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
