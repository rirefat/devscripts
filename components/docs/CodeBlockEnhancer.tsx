"use client";

import { useEffect, useRef } from "react";

interface CodeBlockEnhancerProps {
  html: string;
}

export default function CodeBlockEnhancer({ html }: CodeBlockEnhancerProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const cleanups: Array<() => void> = [];
    const preBlocks = container.querySelectorAll<HTMLPreElement>("pre");

    for (const pre of preBlocks) {
      const codeEl = pre.querySelector("code");
      if (!codeEl) continue;

      pre.classList.add("code-block-enhanced");

      const langClass = Array.from(codeEl.classList).find((cls) =>
        cls.startsWith("language-")
      );
      const langLabel = langClass ? langClass.replace("language-", "") : "code";

      const toolbar = document.createElement("div");
      toolbar.className = "code-block-toolbar";

      const badge = document.createElement("span");
      badge.className = "code-block-lang";
      badge.textContent = langLabel;

      const copyBtn = document.createElement("button");
      copyBtn.type = "button";
      copyBtn.className = "code-block-copy";
      copyBtn.textContent = "Copy";
      copyBtn.setAttribute("aria-label", `Copy ${langLabel} code`);

      let resetTimer: ReturnType<typeof setTimeout> | null = null;

      const handleCopy = async () => {
        const text = codeEl.textContent ?? "";
        try {
          await navigator.clipboard.writeText(text);
          copyBtn.textContent = "Copied!";
          copyBtn.dataset.copied = "true";
        } catch {
          copyBtn.textContent = "Failed";
        }

        if (resetTimer) clearTimeout(resetTimer);
        resetTimer = setTimeout(() => {
          copyBtn.textContent = "Copy";
          delete copyBtn.dataset.copied;
        }, 1800);
      };

      copyBtn.addEventListener("click", handleCopy);
      toolbar.appendChild(badge);
      toolbar.appendChild(copyBtn);
      pre.prepend(toolbar);

      cleanups.push(() => {
        if (resetTimer) clearTimeout(resetTimer);
        copyBtn.removeEventListener("click", handleCopy);
        toolbar.remove();
      });
    }

    return () => {
      for (const cleanup of cleanups) {
        cleanup();
      }
    };
  }, [html]);

  return (
    <div
      ref={containerRef}
      className="mt-6"
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
