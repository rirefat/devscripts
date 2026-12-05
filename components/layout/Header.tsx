"use client";

import { useCallback, useEffect, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import Image from "next/image";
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
  const pathName = usePathname();

  const openSearch = useCallback(() => {
    setSearchMounted(true);
    setSearchOpen(true);
  }, []);

  const closeSearch = useCallback(() => {
    setSearchOpen(false);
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
      <header className="fixed inset-x-0 top-0 z-40 h-14 border-b border-zinc-900/10 bg-white/80 backdrop-blur-md dark:border-white/10 dark:bg-dark/85">
        <div className="flex h-full items-center justify-between gap-3 px-4 sm:px-6">
          {/* Left: Brand Logo (Desktop) & Mobile Controls */}
          <div className="flex min-w-0 flex-1 items-center gap-3 lg:flex-initial">
            <button
              type="button"
              onClick={() => setShowDropdown((prev) => !prev)}
              aria-label="Toggle navigation"
              aria-expanded={showDropdown}
              aria-controls="mobile-sidebar"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-zinc-700 transition hover:bg-zinc-900/5 hover:text-zinc-950 dark:text-zinc-300 dark:hover:bg-white/10 dark:hover:text-white lg:hidden"
            >
              {showDropdown ? (
                <FiX className="h-5 w-5" aria-hidden="true" />
              ) : (
                <FiMenu className="h-5 w-5" aria-hidden="true" />
              )}
            </button>

            <Link
              aria-label={`${siteConfig.name} Home`}
              href="/"
              className="shrink-0 lg:hidden"
            >
              <Image
                src="/logo.png"
                alt={siteConfig.name}
                className="h-auto w-9 object-cover"
                width={36}
                height={36}
                sizes="36px"
              />
            </Link>

            <div className="hidden lg:flex lg:w-64 lg:items-center xl:w-72">
              <Logo />
            </div>

            <button
              type="button"
              onClick={openSearch}
              aria-label="Search documentation"
              className="flex h-8 min-w-0 flex-1 items-center gap-2 rounded-full bg-white px-3 text-sm text-zinc-500 ring-1 ring-zinc-900/10 transition hover:ring-zinc-900/20 dark:bg-white/5 dark:text-zinc-400 dark:ring-inset dark:ring-white/10 dark:hover:ring-white/20 lg:hidden"
            >
              <FiSearch className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="truncate">Search docs...</span>
            </button>
          </div>

          {/* Center: Dedicated Top Navigation Menu (Desktop) */}
          <nav
            aria-label="Primary"
            className="hidden items-center lg:flex lg:flex-1"
          >
            <ul role="list" className="flex items-center gap-1">
              {siteConfig.mainNav.map((item) => {
                const active = isNavItemActive(item.href, item.matchPrefix);

                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      aria-current={active ? "page" : undefined}
                      className={`inline-flex items-center rounded-md px-2.5 py-1.5 text-sm transition xl:px-3 ${
                        active
                          ? "bg-emerald-500/10 font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-600/20 dark:bg-emerald-400/15 dark:text-emerald-300 dark:ring-emerald-400/25"
                          : "font-medium text-zinc-700 hover:bg-zinc-900/5 hover:text-zinc-950 dark:text-zinc-300 dark:hover:bg-white/5 dark:hover:text-white"
                      }`}
                    >
                      {item.label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>

          {/* Right: Search, Theme Toggle, GitHub */}
          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={openSearch}
              aria-label="Search documentation"
              className="hidden h-9 w-44 items-center gap-2 rounded-full bg-white px-3 text-sm text-zinc-500 ring-1 ring-zinc-900/10 transition hover:ring-zinc-900/20 dark:bg-white/5 dark:text-zinc-400 dark:ring-inset dark:ring-white/10 dark:hover:ring-white/20 lg:flex xl:w-60"
            >
              <FiSearch className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="truncate">Search docs...</span>
              <kbd className="ml-auto hidden shrink-0 rounded bg-zinc-100 px-1.5 py-0.5 font-sans text-2xs font-medium text-zinc-500 ring-1 ring-zinc-900/10 dark:bg-zinc-800 dark:text-zinc-400 dark:ring-white/10 sm:inline-block">
                ⌘K
              </kbd>
            </button>
            <ThemeToggle />
            <Link
              href={siteConfig.github.repoUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`${siteConfig.name} on GitHub`}
              className="flex h-8 w-8 items-center justify-center rounded-md text-zinc-700 transition hover:bg-zinc-900/5 hover:text-zinc-900 dark:text-zinc-300 dark:hover:bg-white/10 dark:hover:text-white"
            >
              <FaGithub size="1.35em" aria-hidden="true" />
            </Link>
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
