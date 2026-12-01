"use client";

import { useEffect } from "react";
import { MdSunny } from "react-icons/md";
import { IoMdMoon } from "react-icons/io";

const STORAGE_KEY = "color-scheme";

function getSystemScheme() {
  return window.matchMedia("(prefers-color-scheme: dark)").matches
    ? "dark"
    : "light";
}

function getStoredScheme() {
  try {
    const value = window.localStorage.getItem(STORAGE_KEY);
    return value === "light" || value === "dark" ? value : null;
  } catch {
    return null;
  }
}

function applySchemeMeta(scheme) {
  let meta = document.querySelector('meta[name="color-scheme"]');
  if (!meta) {
    meta = document.createElement("meta");
    meta.name = "color-scheme";
    document.head.appendChild(meta);
  }
  meta.content = scheme ?? "light dark";
}

export default function ThemeToggle() {
  useEffect(() => {
    const handleStorage = (event) => {
      if (event.key === STORAGE_KEY || event.key === null) {
        const stored = getStoredScheme();
        applySchemeMeta(stored);
      }
    };

    window.addEventListener("storage", handleStorage);
    return () => window.removeEventListener("storage", handleStorage);
  }, []);

  const handleToggle = () => {
    const systemScheme = getSystemScheme();
    const meta = document.querySelector('meta[name="color-scheme"]');
    const currentMeta = meta?.content;
    const currentScheme =
      currentMeta === "light" || currentMeta === "dark"
        ? currentMeta
        : systemScheme;

    const targetScheme = currentScheme === "dark" ? "light" : "dark";

    if (targetScheme === systemScheme) {
      try {
        window.localStorage.removeItem(STORAGE_KEY);
      } catch {
        // Storage may be blocked; still apply the override to the page.
      }
      applySchemeMeta(null);
    } else {
      try {
        window.localStorage.setItem(STORAGE_KEY, targetScheme);
      } catch {
        // Storage may be blocked; still apply the override to the page.
      }
      applySchemeMeta(targetScheme);
    }
  };

  return (
    <button
      type="button"
      onClick={handleToggle}
      className="flex h-8 w-8 items-center justify-center rounded-md text-zinc-700 transition hover:bg-zinc-900/5 hover:text-zinc-900 dark:text-zinc-300 dark:hover:bg-white/10 dark:hover:text-white"
    >
      <span className="hidden items-center dark:inline-flex">
        <MdSunny size="1.4em" aria-hidden="true" />
        <span className="sr-only">Switch to light theme</span>
      </span>
      <span className="inline-flex items-center dark:hidden">
        <IoMdMoon size="1.4em" aria-hidden="true" />
        <span className="sr-only">Switch to dark theme</span>
      </span>
    </button>
  );
}
