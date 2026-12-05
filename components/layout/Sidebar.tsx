"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { FiChevronDown } from "react-icons/fi";
import { siteConfig } from "@/config/site";
import type { SidebarSection } from "@/types/docs";

interface SidebarProps {
  sections: SidebarSection[];
  showDropdown: boolean;
  setShowDropdown: (open: boolean) => void;
}

export default function Sidebar({
  sections,
  showDropdown,
  setShowDropdown,
}: SidebarProps) {
  const pathName = usePathname();
  const [collapsedSections, setCollapsedSections] = useState<
    Record<string, boolean>
  >({});

  useEffect(() => {
    setShowDropdown(false);
  }, [pathName, setShowDropdown]);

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

  const toggleSection = (title: string) => {
    setCollapsedSections((prev) => ({
      ...prev,
      [title]: !prev[title],
    }));
  };

  const renderSectionList = () => (
    <div className="min-w-0 space-y-6">
      {sections.map((section) => {
        const isCollapsed = Boolean(collapsedSections[section.title]);
        const articleCount = section.items.reduce(
          (sum, item) => sum + 1 + item.children.length,
          0
        );

        return (
          <section key={section.title} className="min-w-0">
            <button
              type="button"
              onClick={() => toggleSection(section.title)}
              aria-expanded={!isCollapsed}
              className="group mb-2 flex w-full min-w-0 items-center justify-between gap-2 rounded-md px-2 py-1 text-left transition hover:bg-zinc-900/5 dark:hover:bg-white/5"
            >
              <span className="min-w-0 truncate text-xs font-semibold uppercase tracking-wider text-zinc-900 dark:text-zinc-100">
                {section.title}
              </span>
              <span className="flex shrink-0 items-center gap-1.5 text-2xs text-zinc-400 dark:text-zinc-500">
                <span>{articleCount}</span>
                <FiChevronDown
                  aria-hidden="true"
                  className={`h-3.5 w-3.5 transition-transform duration-150 ${
                    isCollapsed ? "-rotate-90" : "rotate-0"
                  }`}
                />
              </span>
            </button>

            {!isCollapsed && (
              <div className="relative min-w-0 pl-2">
                <div
                  aria-hidden="true"
                  className="absolute inset-y-0 left-2 w-px bg-zinc-900/10 dark:bg-white/10"
                />
                <ul role="list" className="min-w-0 space-y-0.5">
                  {section.items.map((rootNode) => {
                    const rootActive = isActive(rootNode.href);
                    const hasActiveChild = rootNode.children.some((child) =>
                      isActive(child.href)
                    );

                    return (
                      <li key={rootNode.id} className="relative min-w-0">
                        {rootActive && (
                          <div
                            aria-hidden="true"
                            className="absolute left-0 top-1.5 h-5 w-0.5 rounded-full bg-emerald-500"
                          />
                        )}
                        <Link
                          aria-current={rootActive ? "page" : undefined}
                          onClick={closeDropdown}
                          href={rootNode.href}
                          title={rootNode.title}
                          className={`flex min-w-0 items-center justify-between gap-2 rounded-r-md py-2 pl-4 pr-2 text-sm transition lg:py-1.5 ${
                            rootActive
                              ? "bg-emerald-500/10 font-semibold text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-400"
                              : hasActiveChild
                                ? "font-medium text-zinc-950 dark:text-white"
                                : "text-zinc-700 hover:bg-zinc-900/5 hover:text-zinc-950 dark:text-zinc-300 dark:hover:bg-white/5 dark:hover:text-white"
                          }`}
                        >
                          <span className="min-w-0 flex-1 truncate">
                            {rootNode.title}
                          </span>
                          {rootNode.children.length > 0 && (
                            <span className="shrink-0 rounded-full bg-zinc-900/5 px-1.5 py-0.5 text-2xs text-zinc-500 dark:bg-white/10 dark:text-zinc-400">
                              {rootNode.children.length}
                            </span>
                          )}
                        </Link>

                        {rootNode.children.length > 0 && (
                          <ul role="list" className="mt-0.5 min-w-0 space-y-0.5">
                            {rootNode.children.map((subRoot) => {
                              const subActive = isActive(subRoot.href);

                              return (
                                <li
                                  key={subRoot.id}
                                  className="relative min-w-0"
                                >
                                  {subActive && (
                                    <div
                                      aria-hidden="true"
                                      className="absolute left-0 top-1.5 h-5 w-0.5 rounded-full bg-emerald-500"
                                    />
                                  )}
                                  <Link
                                    aria-current={
                                      subActive ? "page" : undefined
                                    }
                                    onClick={closeDropdown}
                                    href={subRoot.href}
                                    title={subRoot.title}
                                    className={`flex min-w-0 items-start gap-2 rounded-r-md py-1.5 pl-6 pr-2 text-xs leading-5 transition lg:py-1 ${
                                      subActive
                                        ? "bg-emerald-500/10 font-semibold text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-400"
                                        : "text-zinc-600 hover:bg-zinc-900/5 hover:text-zinc-950 dark:text-zinc-400 dark:hover:bg-white/5 dark:hover:text-white"
                                    }`}
                                  >
                                    <span
                                      aria-hidden="true"
                                      className="mt-2 h-1 w-1 shrink-0 rounded-full bg-current opacity-60"
                                    />
                                    <span className="min-w-0 flex-1 break-words">
                                      {subRoot.title}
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
            )}
          </section>
        );
      })}
    </div>
  );

  return (
    <>
      {/* Desktop Fixed Sidepanel (strictly vertical scroll only, zero horizontal scrollbar) */}
      <aside
        aria-label="Documentation sidebar"
        className="sidebar-scroller fixed bottom-0 left-0 top-14 z-30 hidden w-72 overflow-y-auto overflow-x-hidden border-r border-zinc-900/10 bg-white/75 px-4 pb-10 pt-6 backdrop-blur-sm dark:border-white/10 dark:bg-dark/75 lg:block xl:w-80 xl:px-5"
      >
        <nav aria-label="Documentation" className="min-w-0">
          {renderSectionList()}
        </nav>
      </aside>

      {/* Mobile Slide-Over Navigation Drawer */}
      {showDropdown && (
        <div className="lg:hidden">
          <div
            className="fixed inset-0 top-14 z-40 bg-zinc-950/35 backdrop-blur-sm dark:bg-black/55"
            aria-hidden="true"
            onClick={closeDropdown}
          />

          <aside
            id="mobile-sidebar"
            aria-label="Mobile navigation"
            className="sidebar-scroller fixed bottom-0 left-0 top-14 z-50 w-72 max-w-[85dvw] overflow-y-auto overflow-x-hidden border-r border-zinc-900/10 bg-white px-4 pb-12 pt-5 shadow-2xl dark:border-white/10 dark:bg-lighterDark"
          >
            {/* Mobile Main Menu */}
            <nav
              aria-label="Mobile primary menu"
              className="mb-6 border-b border-zinc-900/10 pb-5 dark:border-white/10"
            >
              <p className="mb-2 px-2 text-2xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                Menu
              </p>
              <ul role="list" className="space-y-1">
                {siteConfig.mainNav.map((item) => {
                  const active =
                    item.href === "/"
                      ? pathName === "/"
                      : pathName === item.href ||
                        (item.href === "/docs" && pathName === "/docs");

                  return (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        aria-current={active ? "page" : undefined}
                        onClick={closeDropdown}
                        className={`block rounded-md px-2.5 py-2 text-sm transition ${
                          active
                            ? "bg-emerald-500/10 font-semibold text-emerald-700 dark:bg-emerald-400/15 dark:text-emerald-400"
                            : "text-zinc-700 hover:bg-zinc-900/5 hover:text-zinc-950 dark:text-zinc-300 dark:hover:bg-white/5 dark:hover:text-white"
                        }`}
                      >
                        {item.label}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </nav>

            {/* Mobile Categorized Documentation List */}
            <nav aria-label="Mobile documentation" className="min-w-0">
              {renderSectionList()}
            </nav>
          </aside>
        </div>
      )}
    </>
  );
}
