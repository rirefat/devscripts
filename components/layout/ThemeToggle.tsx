"use client";

import { useEffect, useRef, type MouseEvent } from "react";

const STORAGE_KEY = "color-scheme";
const REVEAL_DURATION_MS = 750;
const REVEAL_EASING = "cubic-bezier(0.65, 0, 0.35, 1)";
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

  const handleToggle = (event: MouseEvent<HTMLButtonElement>) => {
    const button = event.currentTarget;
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

    // The new theme expands as a circle from the toggle's center
    // (works for keyboard activation too, since we don't rely on pointer coords).
    const rect = button.getBoundingClientRect();
    const x = rect.left + rect.width / 2;
    const y = rect.top + rect.height / 2;
    const endRadius = Math.hypot(
      Math.max(x, window.innerWidth - x),
      Math.max(y, window.innerHeight - y)
    );

    root.dataset.themeTransition = "reveal";
    button.dataset.pulse = "false";
    // Force reflow so the pulse animation restarts on rapid toggles
    void button.offsetWidth;
    button.dataset.pulse = "true";

    const transition = doc.startViewTransition(() => {
      commitThemeChange();
    });

    transition.ready
      .then(() => {
        root.animate(
          {
            clipPath: [
              `circle(0px at ${x}px ${y}px)`,
              `circle(${endRadius}px at ${x}px ${y}px)`,
            ],
          },
          {
            duration: REVEAL_DURATION_MS,
            easing: REVEAL_EASING,
            fill: "both",
            pseudoElement: "::view-transition-new(root)",
          }
        );

        // The outgoing theme sinks into night or washes out into daylight
        root.animate(
          {
            filter: [
              "brightness(1)",
              targetScheme === "dark" ? "brightness(0.55)" : "brightness(1.2)",
            ],
          },
          {
            duration: REVEAL_DURATION_MS,
            easing: REVEAL_EASING,
            fill: "both",
            pseudoElement: "::view-transition-old(root)",
          }
        );
      })
      .catch(() => {
        // Transition was skipped (e.g. tab hidden); the theme is already applied.
      });

    transition.finished.finally(() => {
      if (transitionSeqRef.current === seq) {
        delete root.dataset.themeTransition;
        button.dataset.pulse = "false";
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
