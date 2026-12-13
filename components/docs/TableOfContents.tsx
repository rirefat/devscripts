"use client";

import { useEffect, useId, useRef, useState } from "react";
import { FiChevronDown, FiList } from "react-icons/fi";
import type { TocHeading } from "@/types/docs";

interface TableOfContentsProps {
  headings: TocHeading[];
  variant?: "sidebar" | "inline";
}

export default function TableOfContents({
  headings,
  variant = "sidebar",
}: TableOfContentsProps) {
  const navRef = useRef<HTMLElement>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const panelId = useId();

  useEffect(() => {
    if (variant !== "sidebar") return;
    const nav = navRef.current;
    if (!nav || headings.length === 0) return;

    const links = Array.from(
      nav.querySelectorAll<HTMLAnchorElement>("a[href^='#']")
    );
    if (links.length === 0) return;

    const supportsNativeScrollspy =
      typeof CSS !== "undefined" &&
      typeof CSS.supports === "function" &&
      CSS.supports("scroll-target-group: auto");

    if (supportsNativeScrollspy) {
      const syncAriaCurrent = () => {
        const currentLink = nav.querySelector("a:target-current");
        for (const link of links) {
          link.setAttribute(
            "aria-current",
            link === currentLink ? "true" : "false"
          );
        }
      };

      syncAriaCurrent();
      document.addEventListener("scrollend", syncAriaCurrent);
      return () => {
        document.removeEventListener("scrollend", syncAriaCurrent);
      };
    }

    // Fallback for browsers without scroll-target-group support
    const headingElements = headings
      .map((heading) => document.getElementById(heading.id))
      .filter((el): el is HTMLElement => el !== null);

    if (headingElements.length === 0) return;

    const setActiveId = (activeId: string) => {
      for (const link of links) {
        const isActive = link.getAttribute("href") === `#${activeId}`;
        link.classList.toggle("target-current", isActive);
        link.setAttribute("aria-current", isActive ? "true" : "false");
      }
    };

    setActiveId(headingElements[0].id);

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setActiveId(entry.target.id);
            break;
          }
        }
      },
      { rootMargin: "-80px 0px -65% 0px", threshold: 0 }
    );

    for (const el of headingElements) {
      observer.observe(el);
    }

    return () => observer.disconnect();
  }, [headings, variant]);

  if (headings.length === 0) {
    return null;
  }

  if (variant === "inline") {
    return (
      <div className="not-prose sticky top-[calc(var(--header-height)+0.25rem)] z-20 mb-8 rounded-xl border border-zinc-900/10 bg-white/90 shadow-sm backdrop-blur-md dark:border-white/10 dark:bg-lighterDark/90 xl:hidden">
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-expanded={mobileOpen}
          aria-controls={panelId}
          className="flex min-h-[44px] w-full items-center justify-between gap-2 px-4 py-2.5 text-left text-xs font-semibold uppercase tracking-wider text-zinc-900 dark:text-slate-200"
        >
          <span className="inline-flex items-center gap-2">
            <FiList
              className="h-4 w-4 text-emerald-600 dark:text-emerald-400"
              aria-hidden="true"
            />
            <span>On This Page</span>
            <span className="rounded-full bg-zinc-200/80 px-1.5 py-0.5 text-2xs font-medium text-zinc-600 dark:bg-white/10 dark:text-zinc-400">
              {headings.length}
            </span>
          </span>
          <FiChevronDown
            aria-hidden="true"
            className={`h-4 w-4 text-zinc-500 transition-transform duration-200 ${
              mobileOpen ? "rotate-180" : "rotate-0"
            }`}
          />
        </button>

        {mobileOpen && (
          <nav
            id={panelId}
            aria-label="On this page"
            className="sidebar-scroller max-h-[50dvh] overflow-y-auto overflow-x-hidden border-t border-zinc-900/10 px-4 py-3 dark:border-white/10"
          >
            <ul className="space-y-1 text-sm">
              {headings.map((heading) => (
                <li key={heading.id}>
                  <a
                    href={`#${heading.id}`}
                    onClick={() => setMobileOpen(false)}
                    className={`block break-words rounded-md py-2 text-zinc-600 transition hover:text-emerald-600 dark:text-zinc-300 dark:hover:text-emerald-400 ${
                      heading.level === 3 ? "pl-4 text-xs" : "font-medium"
                    }`}
                  >
                    {heading.text}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        )}
      </div>
    );
  }

  return (
    <aside className="hidden xl:block xl:w-56 xl:shrink-0 2xl:w-64">
      <div className="sidebar-scroller sticky top-[calc(var(--header-height)+1.5rem)] max-h-[calc(100dvh-var(--header-height)-2.5rem)] overflow-y-auto overflow-x-hidden pl-2">
        <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-zinc-900 dark:text-slate-200">
          On This Page
        </p>
        <nav ref={navRef} aria-label="On this page" className="toc-scrollspy">
          <ul className="space-y-1.5 border-l border-zinc-900/10 text-xs dark:border-white/10">
            {headings.map((heading) => (
              <li key={heading.id} className="min-w-0">
                <a
                  href={`#${heading.id}`}
                  className={`toc-link block break-words border-l-2 border-transparent py-0.5 text-zinc-600 transition hover:text-zinc-900 dark:text-slate-400 dark:hover:text-slate-200 ${
                    heading.level === 3 ? "pl-5" : "pl-3"
                  }`}
                >
                  {heading.text}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </aside>
  );
}
