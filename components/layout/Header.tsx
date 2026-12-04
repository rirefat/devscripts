"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { FaGithub } from "react-icons/fa6";
import type { NavItem, SearchDocument } from "@/types/docs";
import { siteConfig } from "@/config/site";
import Logo from "./Logo";
import Sidebar from "./Sidebar";
import ThemeToggle from "./ThemeToggle";
import CommandSearch from "@/components/search/CommandSearch";

interface HeaderProps {
  navTree: NavItem[];
  searchIndex: SearchDocument[];
}

export default function Header({ navTree, searchIndex }: HeaderProps) {
  const [showDropdown, setShowDropdown] = useState(false);

  return (
    <header className="fixed inset-y-0 left-0 z-40 contents w-72 overflow-y-auto border-r border-zinc-900/10 bg-white/60 px-6 pb-8 pt-4 backdrop-blur-sm dark:border-white/10 dark:bg-dark/60 lg:block xl:w-80">
      <Logo />

      {/* Top Navigation Bar */}
      <div className="fixed inset-x-0 top-0 z-50 bg-white/75 px-4 backdrop-blur-md transition dark:bg-dark/80 sm:px-6 lg:left-72 lg:z-30 lg:px-8 xl:left-80">
        <div className="flex h-14 items-center justify-between gap-4 lg:gap-10">
          <div className="absolute inset-x-0 top-full h-px bg-zinc-900/7.5 transition dark:bg-white/7.5" />

          {/* Desktop Search */}
          <CommandSearch documents={searchIndex} />

          {/* Mobile Controls */}
          <div className="flex flex-1 items-center gap-3 lg:hidden">
            <button
              type="button"
              onClick={() => setShowDropdown((prev) => !prev)}
              aria-label="Toggle navigation"
              aria-expanded={showDropdown}
              aria-controls="mobile-sidebar"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md transition hover:bg-zinc-900/5 dark:hover:bg-white/10"
            >
              <Image
                src={showDropdown ? "/close.svg" : "/hamburger.svg"}
                height={18}
                width={18}
                alt=""
                aria-hidden="true"
                className="h-4 w-4 dark:invert"
              />
            </button>

            <Link
              aria-label={`${siteConfig.name} Home`}
              href="/"
              className="shrink-0"
            >
              <Image
                src="/logo.png"
                alt={siteConfig.name}
                className="h-auto w-10 object-cover"
                width={80}
                height={80}
                priority
              />
            </Link>

            <CommandSearch documents={searchIndex} compact />
          </div>

          <div className="flex shrink-0 items-center gap-2">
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
      </div>

      {/* Navigation Sidebar */}
      <Sidebar
        navTree={navTree}
        showDropdown={showDropdown}
        setShowDropdown={setShowDropdown}
      />
    </header>
  );
}
