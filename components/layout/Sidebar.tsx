"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { type CSSProperties, memo, useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import {
  FiBookOpen,
  FiCheckCircle,
  FiChevronDown,
  FiChevronRight,
  FiCloud,
  FiCompass,
  FiCpu,
  FiDatabase,
  FiFolder,
  FiLayers,
  FiLayout,
  FiMaximize2,
  FiMinimize2,
  FiSearch,
  FiServer,
  FiShare2,
  FiShield,
  FiTool,
  FiUsers,
  FiX,
} from "react-icons/fi";
import { siteConfig } from "@/config/site";
import type { SidebarSection } from "@/types/docs";

interface SidebarProps {
  sections: SidebarSection[];
  showDropdown: boolean;
  setShowDropdown: (open: boolean) => void;
}

interface SectionTheme {
  icon: React.ComponentType<{ className?: string; "aria-hidden"?: boolean }>;
  badgeClass: string;
}

const SECTION_THEMES: Record<string, SectionTheme> = {
  "getting started": {
    icon: FiCompass,
    badgeClass:
      "bg-emerald-500/12 text-emerald-600 ring-emerald-500/20 dark:bg-emerald-400/15 dark:text-emerald-300 dark:ring-emerald-400/25",
  },
  frontend: {
    icon: FiLayout,
    badgeClass:
      "bg-sky-500/12 text-sky-600 ring-sky-500/20 dark:bg-sky-400/15 dark:text-sky-300 dark:ring-sky-400/25",
  },
  backend: {
    icon: FiServer,
    badgeClass:
      "bg-amber-500/12 text-amber-600 ring-amber-500/20 dark:bg-amber-400/15 dark:text-amber-300 dark:ring-amber-400/25",
  },
  databases: {
    icon: FiDatabase,
    badgeClass:
      "bg-indigo-500/12 text-indigo-600 ring-indigo-500/20 dark:bg-indigo-400/15 dark:text-indigo-300 dark:ring-indigo-400/25",
  },
  "system design": {
    icon: FiShare2,
    badgeClass:
      "bg-fuchsia-500/12 text-fuchsia-600 ring-fuchsia-500/20 dark:bg-fuchsia-400/15 dark:text-fuchsia-300 dark:ring-fuchsia-400/25",
  },
  ai: {
    icon: FiCpu,
    badgeClass:
      "bg-violet-500/12 text-violet-600 ring-violet-500/20 dark:bg-violet-400/15 dark:text-violet-300 dark:ring-violet-400/25",
  },
  "devops & cloud": {
    icon: FiCloud,
    badgeClass:
      "bg-cyan-500/12 text-cyan-600 ring-cyan-500/20 dark:bg-cyan-400/15 dark:text-cyan-300 dark:ring-cyan-400/25",
  },
  security: {
    icon: FiShield,
    badgeClass:
      "bg-orange-500/12 text-orange-600 ring-orange-500/20 dark:bg-orange-400/15 dark:text-orange-300 dark:ring-orange-400/25",
  },
  "testing & qa": {
    icon: FiCheckCircle,
    badgeClass:
      "bg-lime-500/12 text-lime-700 ring-lime-500/20 dark:bg-lime-400/15 dark:text-lime-300 dark:ring-lime-400/25",
  },
  "tools & resources": {
    icon: FiTool,
    badgeClass:
      "bg-teal-500/12 text-teal-600 ring-teal-500/20 dark:bg-teal-400/15 dark:text-teal-300 dark:ring-teal-400/25",
  },
  community: {
    icon: FiUsers,
    badgeClass:
      "bg-rose-500/12 text-rose-600 ring-rose-500/20 dark:bg-rose-400/15 dark:text-rose-300 dark:ring-rose-400/25",
  },
};

const DEFAULT_SECTION_THEME: SectionTheme = {
  icon: FiFolder,
  badgeClass:
    "bg-zinc-500/10 text-zinc-600 ring-zinc-500/20 dark:bg-zinc-400/10 dark:text-zinc-300 dark:ring-zinc-400/20",
};

function getSectionTheme(title: string): SectionTheme {
  return SECTION_THEMES[title.trim().toLowerCase()] ?? DEFAULT_SECTION_THEME;
}

const Sidebar = memo(function Sidebar({
  sections,
  showDropdown,
  setShowDropdown,
}: SidebarProps) {
  const pathName = usePathname();
  const router = useRouter();
  const desktopScrollRef = useRef<HTMLDivElement>(null);
  const drawerRootRef = useRef<HTMLDivElement>(null);

  // Drawer is mounted lazily on first open, then kept mounted so it can
  // animate out as smoothly as it animates in.
  const [drawerMounted, setDrawerMounted] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const [filterQuery, setFilterQuery] = useState("");
  const deferredFilterQuery = useDeferredValue(filterQuery);
  const [collapsedSections, setCollapsedSections] = useState<
    Record<string, boolean>
  >({});
  const [expandedParents, setExpandedParents] = useState<
    Record<string, boolean>
  >({});

  const prefetchRoute = useCallback(
    (href: string) => {
      router.prefetch(href);
    },
    [router]
  );

  // Total published docs count across all sections
  const totalArticleCount = useMemo(
    () =>
      sections.reduce(
        (total, section) =>
          total +
          section.items.reduce((sum, item) => sum + 1 + item.children.length, 0),
        0
      ),
    [sections]
  );

  // Drive the drawer's data-state; wait two frames after mounting so the
  // closed state is painted before transitioning to open.
  useEffect(() => {
    if (!showDropdown) {
      setDrawerOpen(false);
      return;
    }
    setDrawerMounted(true);
    let secondFrame = 0;
    const firstFrame = requestAnimationFrame(() => {
      secondFrame = requestAnimationFrame(() => setDrawerOpen(true));
    });
    return () => {
      cancelAnimationFrame(firstFrame);
      cancelAnimationFrame(secondFrame);
    };
  }, [showDropdown]);

  // Keep the closed drawer out of the tab order and accessibility tree
  useEffect(() => {
    const root = drawerRootRef.current;
    if (root) root.inert = !drawerOpen;
  }, [drawerOpen, drawerMounted]);

  // Close mobile drawer on route change
  useEffect(() => {
    setShowDropdown(false);
  }, [pathName, setShowDropdown]);

  // Auto-expand the section and parent track containing the active route
  useEffect(() => {
    for (const section of sections) {
      for (const item of section.items) {
        const matchesRoot = item.href === pathName;
        const matchesChild = item.children.some(
          (child) => child.href === pathName
        );
        if (matchesRoot || matchesChild) {
          setCollapsedSections((prev) =>
            prev[section.title] ? { ...prev, [section.title]: false } : prev
          );
          if (item.children.length > 0) {
            setExpandedParents((prev) =>
              prev[item.id] ? prev : { ...prev, [item.id]: true }
            );
          }
          break;
        }
      }
    }
  }, [pathName, sections]);

  // Gently bring active link into view on desktop when navigating directly
  useEffect(() => {
    const container = desktopScrollRef.current;
    if (!container) return;
    const activeEl = container.querySelector<HTMLElement>(
      'a[aria-current="page"]'
    );
    if (activeEl) {
      activeEl.scrollIntoView({ block: "nearest" });
    }
  }, [pathName]);

  // Lock background scroll, handle Escape, and auto-close if resized to desktop
  useEffect(() => {
    if (!showDropdown) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setShowDropdown(false);
      }
    };

    const mediaQuery = window.matchMedia("(min-width: 1024px)");
    const handleViewportChange = (event: MediaQueryListEvent) => {
      if (event.matches) {
        setShowDropdown(false);
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    mediaQuery.addEventListener("change", handleViewportChange);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKeyDown);
      mediaQuery.removeEventListener("change", handleViewportChange);
    };
  }, [showDropdown, setShowDropdown]);

  const normalizedFilter = deferredFilterQuery.trim().toLowerCase();

  const filteredSections = useMemo(() => {
    if (!normalizedFilter) return sections;

    return sections
      .map((section) => {
        const sectionTitleMatch = section.title
          .toLowerCase()
          .includes(normalizedFilter);

        const matchingItems = section.items
          .map((item) => {
            const rootMatch =
              sectionTitleMatch ||
              item.title.toLowerCase().includes(normalizedFilter);
            const matchingChildren = item.children.filter((child) =>
              child.title.toLowerCase().includes(normalizedFilter)
            );

            if (rootMatch) {
              return item;
            }
            if (matchingChildren.length > 0) {
              return { ...item, children: matchingChildren };
            }
            return null;
          })
          .filter((item): item is NonNullable<typeof item> => item !== null);

        if (matchingItems.length === 0) return null;
        return { ...section, items: matchingItems };
      })
      .filter((section): section is SidebarSection => section !== null);
  }, [sections, normalizedFilter]);

  const allCollapsed = useMemo(
    () =>
      sections.length > 0 &&
      sections.every((section) => Boolean(collapsedSections[section.title])),
    [sections, collapsedSections]
  );

  const toggleAllSections = () => {
    if (allCollapsed) {
      setCollapsedSections({});
    } else {
      const next: Record<string, boolean> = {};
      for (const section of sections) {
        next[section.title] = true;
      }
      setCollapsedSections(next);
    }
  };

  const toggleSection = (title: string) => {
    setCollapsedSections((prev) => ({
      ...prev,
      [title]: !prev[title],
    }));
  };

  const toggleParent = (parentId: string) => {
    setExpandedParents((prev) => ({
      ...prev,
      [parentId]: !prev[parentId],
    }));
  };

  const isActive = (href: string) => pathName === href;
  const closeDropdown = () => setShowDropdown(false);

  const renderFilterToolbar = () => (
    <div className="mb-4 flex items-center gap-1.5">
      <div className="relative min-w-0 flex-1">
        <FiSearch
          aria-hidden="true"
          className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-400"
        />
        <input
          type="text"
          value={filterQuery}
          onChange={(e) => setFilterQuery(e.target.value)}
          placeholder="Filter topics..."
          aria-label="Filter sidebar topics"
          className="h-10 w-full min-w-0 rounded-lg border border-zinc-900/10 bg-zinc-50/80 pl-8 pr-8 text-base text-zinc-800 placeholder:text-zinc-400 transition focus:border-emerald-500/50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/15 dark:border-white/10 dark:bg-white/[0.04] dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:focus:border-emerald-400/50 dark:focus:bg-white/[0.07] lg:h-8 lg:pr-7 lg:text-xs"
        />
        {filterQuery && (
          <button
            type="button"
            onClick={() => setFilterQuery("")}
            aria-label="Clear topic filter"
            className="absolute right-1.5 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded text-zinc-400 hover:bg-zinc-200/70 hover:text-zinc-700 dark:hover:bg-white/10 dark:hover:text-zinc-200 lg:h-5 lg:w-5"
          >
            <FiX className="h-3.5 w-3.5 lg:h-3 lg:w-3" aria-hidden="true" />
          </button>
        )}
      </div>

      <button
        type="button"
        onClick={toggleAllSections}
        title={allCollapsed ? "Expand all sections" : "Collapse all sections"}
        aria-label={
          allCollapsed ? "Expand all sections" : "Collapse all sections"
        }
        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-zinc-900/10 bg-zinc-50/80 text-zinc-500 transition hover:border-zinc-900/20 hover:bg-zinc-100 hover:text-zinc-800 dark:border-white/10 dark:bg-white/[0.04] dark:text-zinc-400 dark:hover:bg-white/10 dark:hover:text-zinc-100 lg:h-8 lg:w-8"
      >
        {allCollapsed ? (
          <FiMaximize2 className="h-3.5 w-3.5" aria-hidden="true" />
        ) : (
          <FiMinimize2 className="h-3.5 w-3.5" aria-hidden="true" />
        )}
      </button>
    </div>
  );

  const renderSectionList = () => {
    if (filteredSections.length === 0) {
      return (
        <div className="rounded-xl border border-dashed border-zinc-900/15 px-4 py-8 text-center dark:border-white/15">
          <p className="text-xs font-medium text-zinc-600 dark:text-zinc-400">
            No topics match &ldquo;{filterQuery.trim()}&rdquo;
          </p>
          <button
            type="button"
            onClick={() => setFilterQuery("")}
            className="mt-2 text-xs font-semibold text-emerald-600 hover:underline dark:text-emerald-400"
          >
            Reset filter
          </button>
        </div>
      );
    }

    return (
      <div className="min-w-0 space-y-4">
        {filteredSections.map((section) => {
          const isCollapsed =
            !normalizedFilter && Boolean(collapsedSections[section.title]);
          const articleCount = section.items.reduce(
            (sum, item) => sum + 1 + item.children.length,
            0
          );
          const theme = getSectionTheme(section.title);
          const SectionIcon = theme.icon;

          const hasActiveInSection = section.items.some(
            (item) =>
              isActive(item.href) ||
              item.children.some((child) => isActive(child.href))
          );

          return (
            <section key={section.title} className="min-w-0">
              <button
                type="button"
                onClick={() => toggleSection(section.title)}
                aria-expanded={!isCollapsed}
                className={`group flex w-full min-w-0 items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-left transition ${
                  hasActiveInSection
                    ? "bg-zinc-900/[0.04] dark:bg-white/[0.05]"
                    : "hover:bg-zinc-900/[0.04] dark:hover:bg-white/[0.04]"
                }`}
              >
                <span className="flex min-w-0 items-center gap-2">
                  <span
                    className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md ring-1 ring-inset ${theme.badgeClass}`}
                  >
                    <SectionIcon className="h-3.5 w-3.5" aria-hidden={true} />
                  </span>
                  <span className="min-w-0 truncate text-xs font-semibold tracking-wide text-zinc-900 dark:text-slate-200">
                    {section.title}
                  </span>
                </span>

                <span className="flex shrink-0 items-center gap-1.5">
                  <span className="rounded-full bg-zinc-900/5 px-1.5 py-0.5 text-[10px] font-medium tabular-nums text-zinc-500 dark:bg-white/10 dark:text-zinc-400">
                    {articleCount}
                  </span>
                  <FiChevronDown
                    aria-hidden="true"
                    className={`h-3.5 w-3.5 text-zinc-400 transition-transform duration-200 ${
                      isCollapsed ? "-rotate-90" : "rotate-0"
                    }`}
                  />
                </span>
              </button>

              <div
                className={`sidebar-accordion ${
                  isCollapsed ? "is-collapsed" : "is-open"
                }`}
              >
                <div className="min-w-0 overflow-hidden">
                  <div className="relative mt-1.5 min-w-0 pl-3">
                    <div
                      aria-hidden="true"
                      className="absolute bottom-1 left-3 top-1 w-px bg-gradient-to-b from-zinc-900/15 via-zinc-900/10 to-transparent dark:from-white/15 dark:via-white/10"
                    />
                    <ul role="list" className="min-w-0 space-y-0.5">
                      {section.items.map((rootNode) => {
                        const rootActive = isActive(rootNode.href);
                        const hasChildren = rootNode.children.length > 0;
                        const hasActiveChild = rootNode.children.some((child) =>
                          isActive(child.href)
                        );
                        const isParentExpanded =
                          Boolean(normalizedFilter) ||
                          rootActive ||
                          hasActiveChild ||
                          Boolean(expandedParents[rootNode.id]);

                        return (
                          <li key={rootNode.id} className="relative min-w-0">
                            {rootActive && (
                              <span
                                aria-hidden="true"
                                className="absolute -left-[0.5px] top-1.5 h-5 w-[2.5px] rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.65)]"
                              />
                            )}

                            <div className="flex min-w-0 items-center gap-0.5">
                              <Link
                                aria-current={rootActive ? "page" : undefined}
                                prefetch={false}
                                onMouseEnter={() => prefetchRoute(rootNode.href)}
                                onFocus={() => prefetchRoute(rootNode.href)}
                                onClick={closeDropdown}
                                href={rootNode.href}
                                title={rootNode.title}
                                className={`flex min-w-0 flex-1 items-center gap-2 rounded-lg py-2 pl-3 pr-2 text-[13px] leading-5 transition lg:py-1.5 ${
                                  rootActive
                                    ? "bg-gradient-to-r from-emerald-500/15 via-emerald-500/8 to-transparent font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-500/20 dark:from-emerald-400/15 dark:via-emerald-400/8 dark:text-emerald-300 dark:ring-emerald-400/25"
                                    : hasActiveChild
                                      ? "font-medium text-zinc-950 hover:bg-zinc-900/[0.04] dark:text-slate-200 dark:hover:bg-white/[0.04]"
                                      : "text-zinc-700 hover:bg-zinc-900/[0.04] hover:text-zinc-950 dark:text-slate-300/90 dark:hover:bg-white/[0.04] dark:hover:text-slate-100"
                                }`}
                              >
                                <span className="min-w-0 flex-1 truncate">
                                  {rootNode.title}
                                </span>
                                {hasChildren && (
                                  <span className="shrink-0 text-[10px] font-medium tabular-nums text-zinc-400 dark:text-zinc-500">
                                    {rootNode.children.length}
                                  </span>
                                )}
                              </Link>

                              {hasChildren && (
                                <button
                                  type="button"
                                  onClick={() => toggleParent(rootNode.id)}
                                  aria-expanded={isParentExpanded}
                                  aria-label={`${
                                    isParentExpanded ? "Collapse" : "Expand"
                                  } ${rootNode.title} guides`}
                                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md text-zinc-400 transition hover:bg-zinc-900/5 hover:text-zinc-700 dark:text-zinc-500 dark:hover:bg-white/10 dark:hover:text-zinc-200 lg:h-7 lg:w-7"
                                >
                                  <FiChevronRight
                                    aria-hidden="true"
                                    className={`h-3.5 w-3.5 transition-transform duration-200 ${
                                      isParentExpanded ? "rotate-90" : "rotate-0"
                                    }`}
                                  />
                                </button>
                              )}
                            </div>

                            {hasChildren && (
                              <div
                                className={`sidebar-accordion ${
                                  isParentExpanded ? "is-open" : "is-collapsed"
                                }`}
                              >
                                <div className="min-w-0 overflow-hidden">
                                  <ul
                                    role="list"
                                    className="relative ml-3 mt-1 min-w-0 space-y-0.5 border-l border-zinc-900/10 pl-2.5 dark:border-white/10"
                                  >
                                    {rootNode.children.map((subRoot) => {
                                      const subActive = isActive(subRoot.href);

                                      return (
                                        <li
                                          key={subRoot.id}
                                          className="relative min-w-0"
                                        >
                                          {subActive && (
                                            <span
                                              aria-hidden="true"
                                              className="absolute -left-[11px] top-1.5 h-4 w-[2.5px] rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.65)]"
                                            />
                                          )}
                                          <Link
                                            aria-current={
                                              subActive ? "page" : undefined
                                            }
                                            prefetch={false}
                                            onMouseEnter={() =>
                                              prefetchRoute(subRoot.href)
                                            }
                                            onFocus={() =>
                                              prefetchRoute(subRoot.href)
                                            }
                                            onClick={closeDropdown}
                                            href={subRoot.href}
                                            title={subRoot.title}
                                            className={`flex min-w-0 items-start gap-2 rounded-lg px-2.5 py-2 text-[13px] leading-5 transition lg:py-1 lg:text-xs ${
                                              subActive
                                                ? "bg-gradient-to-r from-emerald-500/15 via-emerald-500/8 to-transparent font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-500/20 dark:from-emerald-400/15 dark:via-emerald-400/8 dark:text-emerald-300 dark:ring-emerald-400/25"
                                                : "text-zinc-600 hover:bg-zinc-900/[0.04] hover:text-zinc-950 dark:text-slate-400 dark:hover:bg-white/[0.04] dark:hover:text-slate-200"
                                            }`}
                                          >
                                            <span className="min-w-0 flex-1 break-words">
                                              {subRoot.title}
                                            </span>
                                          </Link>
                                        </li>
                                      );
                                    })}
                                  </ul>
                                </div>
                              </div>
                            )}
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                </div>
              </div>
            </section>
          );
        })}
      </div>
    );
  };

  const renderSidebarFooter = () => (
    <div className="shrink-0 border-t border-zinc-900/10 bg-white/80 px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 backdrop-blur-md dark:border-white/10 dark:bg-dark/80">
      <div className="flex items-center justify-between gap-2">
        <Link
          href="/docs"
          prefetch={false}
          onMouseEnter={() => prefetchRoute("/docs")}
          onClick={closeDropdown}
          className="inline-flex min-w-0 items-center gap-1.5 py-1 text-xs font-medium text-zinc-600 transition hover:text-emerald-600 dark:text-zinc-400 dark:hover:text-emerald-400"
        >
          <FiBookOpen className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span className="truncate">{totalArticleCount} Guides</span>
        </Link>
        <Link
          href="/docs/contribution-guidelines"
          prefetch={false}
          onMouseEnter={() => prefetchRoute("/docs/contribution-guidelines")}
          onClick={closeDropdown}
          className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-500/10 px-3 py-1 text-[11px] font-medium text-emerald-700 ring-1 ring-inset ring-emerald-500/20 transition hover:bg-emerald-500/15 dark:bg-emerald-400/10 dark:text-emerald-300 dark:ring-emerald-400/25 lg:px-2.5 lg:py-0.5"
        >
          <FiLayers className="h-3 w-3" aria-hidden="true" />
          <span>Contribute</span>
        </Link>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Fixed Modern Sidepanel */}
      <aside
        aria-label="Documentation sidebar"
        className="fixed bottom-0 left-0 top-[var(--header-height)] z-30 hidden w-72 flex-col overflow-hidden border-r border-zinc-900/10 bg-white/75 backdrop-blur-md dark:border-white/10 dark:bg-dark/75 lg:flex xl:w-80"
      >
        <div
          ref={desktopScrollRef}
          className="sidebar-scroller sidebar-fade-mask min-h-0 flex-1 overflow-y-auto overflow-x-hidden px-3.5 pb-10 pt-4 xl:px-4"
        >
          {renderFilterToolbar()}
          <nav aria-label="Documentation" className="min-w-0">
            {renderSectionList()}
          </nav>
        </div>

        {renderSidebarFooter()}
      </aside>

      {/* Mobile Slide-Over Navigation Drawer */}
      {drawerMounted && (
        <div
          ref={drawerRootRef}
          data-state={drawerOpen ? "open" : "closed"}
          aria-hidden={!drawerOpen}
          className="drawer-root lg:hidden"
        >
          <div
            className="drawer-backdrop fixed inset-0 top-[var(--header-height)] z-40 bg-zinc-950/40 backdrop-blur-sm dark:bg-black/60"
            aria-hidden="true"
            onClick={closeDropdown}
          />

          <aside
            id="mobile-sidebar"
            aria-label="Mobile navigation"
            className="drawer-panel fixed bottom-0 left-0 top-[var(--header-height)] z-50 flex w-80 max-w-[88dvw] flex-col overflow-hidden border-r border-zinc-900/10 bg-white pl-[env(safe-area-inset-left)] dark:border-white/10 dark:bg-lighterDark"
          >
            {/* Emerald light-edge that draws itself as the drawer settles */}
            <span aria-hidden="true" className="drawer-edge" />

            <div className="sidebar-scroller min-h-0 flex-1 overflow-y-auto overflow-x-hidden px-4 pb-6 pt-4">
              {/* Compact Mobile Primary Menu Grid */}
              <nav
                aria-label="Mobile primary menu"
                className="mb-5 border-b border-zinc-900/10 pb-4 dark:border-white/10"
              >
                <p
                  className="drawer-stagger mb-2.5 text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400"
                  style={{ "--i": 0 } as CSSProperties}
                >
                  Quick Navigation
                </p>
                <ul role="list" className="grid grid-cols-2 gap-1.5">
                  {siteConfig.mainNav.map((item, index) => {
                    const active =
                      item.href === "/"
                        ? pathName === "/"
                        : pathName === item.href ||
                          (item.href === "/docs" && pathName === "/docs");

                    return (
                      <li
                        key={item.href}
                        className="drawer-stagger last:odd:col-span-2"
                        style={{ "--i": index + 1 } as CSSProperties}
                      >
                        <Link
                          href={item.href}
                          prefetch={false}
                          aria-current={active ? "page" : undefined}
                          onClick={closeDropdown}
                          className={`block truncate rounded-lg px-2.5 py-2.5 text-center text-xs font-medium transition ${
                            active
                              ? "bg-emerald-500/12 font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-500/25 dark:bg-emerald-400/15 dark:text-emerald-300"
                              : "bg-zinc-900/[0.03] text-zinc-700 hover:bg-zinc-900/[0.07] dark:bg-white/[0.04] dark:text-zinc-300 dark:hover:bg-white/[0.08]"
                          }`}
                        >
                          {item.label}
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </nav>

              {/* Filter & Categorized Documentation Tree */}
              <div
                className="drawer-stagger"
                style={{ "--i": siteConfig.mainNav.length + 1 } as CSSProperties}
              >
                {renderFilterToolbar()}
              </div>
              <nav
                aria-label="Mobile documentation"
                className="drawer-stagger min-w-0"
                style={{ "--i": siteConfig.mainNav.length + 2 } as CSSProperties}
              >
                {renderSectionList()}
              </nav>
            </div>

            <div
              className="drawer-stagger"
              style={{ "--i": siteConfig.mainNav.length + 3 } as CSSProperties}
            >
              {renderSidebarFooter()}
            </div>
          </aside>
        </div>
      )}
    </>
  );
});

export default Sidebar;
