"use client";

import { useEffect, useRef } from "react";
import type { TocHeading } from "@/types/docs";

interface TableOfContentsProps {
  headings: TocHeading[];
}

export default function TableOfContents({ headings }: TableOfContentsProps) {
  const navRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const nav = navRef.current;
    if (!nav || headings.length === 0) return;

    const links = Array.from(nav.querySelectorAll<HTMLAnchorElement>("a[href^='#']"));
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
  }, [headings]);

  if (headings.length === 0) {
    return null;
  }

  return (
    <aside className="hidden xl:block xl:w-60 xl:shrink-0">
      <div className="sticky top-24 max-h-[calc(100dvh-7rem)] overflow-y-auto pl-2">
        <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-zinc-900 dark:text-white">
          On This Page
        </p>
        <nav ref={navRef} aria-label="On this page" className="toc-scrollspy">
          <ul className="space-y-1.5 border-l border-zinc-900/10 text-xs dark:border-white/10">
            {headings.map((heading) => (
              <li key={heading.id}>
                <a
                  href={`#${heading.id}`}
                  className={`toc-link block border-l-2 border-transparent py-0.5 text-zinc-600 transition hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white ${
                    heading.level === 3 ? "pl-6" : "pl-3"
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
