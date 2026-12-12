"use client";

import { useEffect, useRef } from "react";

const STORAGE_KEY = "color-scheme";
type ColorScheme = "light" | "dark";

interface ViewTransitionLike {
  ready: Promise<void>;
  finished: Promise<void>;
}

type DocumentWithViewTransition = Document & {
  startViewTransition?: (callback: () => void) => ViewTransitionLike;
};

function getSystemScheme(): ColorScheme {
  return window.matchMedia("(prefers-color-scheme: dark)").matches
    ? "dark"
    : "light";
}

function getStoredScheme(): ColorScheme | null {
  try {
    const value = window.localStorage.getItem(STORAGE_KEY);
    return value === "light" || value === "dark" ? value : null;
  } catch {
    return null;
  }
}

function applySchemeMeta(scheme: ColorScheme | null): void {
  let meta = document.querySelector<HTMLMetaElement>('meta[name="color-scheme"]');
  if (!meta) {
    meta = document.createElement("meta");
    meta.name = "color-scheme";
    document.head.appendChild(meta);
  }
  meta.content = scheme ?? "light dark";
}

export default function ThemeToggle() {
  const transitionSeqRef = useRef(0);

  useEffect(() => {
    const handleStorage = (event: StorageEvent) => {
      if (event.key === STORAGE_KEY || event.key === null) {
        applySchemeMeta(getStoredScheme());
      }
    };

    window.addEventListener("storage", handleStorage);
    return () => window.removeEventListener("storage", handleStorage);
  }, []);

  const handleToggle = () => {
    const systemScheme = getSystemScheme();
    const meta = document.querySelector<HTMLMetaElement>(
      'meta[name="color-scheme"]'
    );
    const currentMeta = meta?.content;
    const currentScheme: ColorScheme =
      currentMeta === "light" || currentMeta === "dark"
        ? currentMeta
        : systemScheme;

    const targetScheme: ColorScheme =
      currentScheme === "dark" ? "light" : "dark";

    const commitThemeChange = () => {
      if (targetScheme === systemScheme) {
        try {
          window.localStorage.removeItem(STORAGE_KEY);
        } catch {
          // Storage may be blocked; still apply the preference to the document.
        }
        applySchemeMeta(null);
      } else {
        try {
          window.localStorage.setItem(STORAGE_KEY, targetScheme);
        } catch {
          // Storage may be blocked; still apply the preference to the document.
        }
        applySchemeMeta(targetScheme);
      }
    };

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    const doc = document as DocumentWithViewTransition;

    // Respect reduced motion or fall back cleanly when View Transitions is unavailable
    if (prefersReducedMotion || typeof doc.startViewTransition !== "function") {
      if (!prefersReducedMotion) {
        document.documentElement.classList.add("theme-switching");
        window.setTimeout(() => {
          document.documentElement.classList.remove("theme-switching");
        }, 700);
      }
      commitThemeChange();
      return;
    }

    const root = document.documentElement;
    const seq = ++transitionSeqRef.current;
    root.dataset.themeTransition = "dissolve";

    const transition = doc.startViewTransition(() => {
      commitThemeChange();
    });

    transition.finished.finally(() => {
      if (transitionSeqRef.current === seq) {
        delete root.dataset.themeTransition;
      }
    });
  };

  return (
    <button
      type="button"
      onClick={handleToggle}
      className="theme-toggle-btn relative flex h-9 w-9 items-center justify-center rounded-full text-zinc-700 transition-colors duration-300 hover:bg-white hover:text-zinc-950 hover:shadow-sm active:scale-95 dark:text-zinc-300 dark:hover:bg-white/10 dark:hover:text-white lg:h-8 lg:w-8"
    >
      {/* Sun icon (visible in dark mode -> switches to light) */}
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="theme-icon-sun absolute h-[18px] w-[18px]"
      >
        <circle cx="12" cy="12" r="4" />
        <path d="M12 2v2" />
        <path d="M12 20v2" />
        <path d="m4.93 4.93 1.41 1.41" />
        <path d="m17.66 17.66 1.41 1.41" />
        <path d="M2 12h2" />
        <path d="M20 12h2" />
        <path d="m6.34 17.66-1.41 1.41" />
        <path d="m19.07 4.93-1.41 1.41" />
      </svg>

      {/* Moon icon (visible in light mode -> switches to dark) */}
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="theme-icon-moon absolute h-[18px] w-[18px]"
      >
        <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
      </svg>

      <span className="sr-only hidden dark:inline">Switch to light theme</span>
      <span className="sr-only inline dark:hidden">Switch to dark theme</span>
    </button>
  );
}
