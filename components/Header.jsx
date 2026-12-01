"use client";

import Link from "next/link";
import Logo from "./Logo";
import Search from "./Search";
import Sidebar from "./Sidebar";
import ThemeToggle from "./ThemeToggle";
import { FaGithub } from "react-icons/fa6";
import Image from "next/image";
import ResponsiveSearch from "./ResponsiveSearch";
import { useState } from "react";

export default function Header({ docs }) {
  const [showDropdown, setShowDropdown] = useState(false);

  const handleDropdown = () => {
    setShowDropdown((state) => !state);
  };

  return (
    <header className="fixed inset-y-0 left-0 z-40 contents w-72 overflow-y-auto border-r border-zinc-900/10 px-6 pb-8 pt-4 dark:border-white/10 lg:block xl:w-80">
      {/* Logo */}
      <Logo />

      {/* Top Navigation Bar */}
      <div
        className="fixed inset-x-0 top-0 z-50 bg-white/[var(--bg-opacity-light)] px-4 backdrop-blur-sm transition dark:bg-dark/80 dark:backdrop-blur sm:px-6 lg:left-72 lg:z-30 lg:px-8 xl:left-80"
        style={{ "--bg-opacity-light": 0.7 }}
      >
        <div className="container flex h-14 items-center justify-between gap-4 lg:gap-12">
          <div className="absolute inset-x-0 top-full h-px bg-zinc-900/7.5 transition dark:bg-white/7.5"></div>
          <Search docs={docs} />

          {/* Responsive Header Controls */}
          <div className="flex flex-1 items-center gap-4 lg:hidden">
            <button
              type="button"
              onClick={handleDropdown}
              aria-label="Toggle navigation"
              aria-expanded={showDropdown}
              aria-controls="mobile-sidebar"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md transition hover:bg-zinc-900/5 dark:hover:bg-white/10"
            >
              <Image
                src={showDropdown ? "/close.svg" : "/hamburger.svg"}
                height={20}
                width={20}
                alt=""
                aria-hidden="true"
                className="h-4 w-4 dark:invert"
              />
            </button>
            <ResponsiveSearch docs={docs} />
          </div>

          <div className="flex shrink-0 items-center gap-3">
            <ThemeToggle />
            <Link
              href="https://github.com/rirefat/devscripts"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="DevScripts on GitHub"
              className="flex h-8 w-8 items-center justify-center rounded-md text-zinc-700 transition hover:bg-zinc-900/5 hover:text-zinc-900 dark:text-zinc-300 dark:hover:bg-white/10 dark:hover:text-white"
            >
              <FaGithub size="1.4em" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>

      {/* Sidebar Section */}
      <Sidebar
        docs={docs}
        showDropdown={showDropdown}
        setShowDropdown={setShowDropdown}
      />
    </header>
  );
}
