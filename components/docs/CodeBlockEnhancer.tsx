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

    const timers = new WeakMap<HTMLButtonElement, ReturnType<typeof setTimeout>>();

    const handleClick = async (event: MouseEvent) => {
      const target = event.target as HTMLElement | null;
      const copyBtn = target?.closest<HTMLButtonElement>(".code-block-copy");
      if (!copyBtn) return;

      const pre = copyBtn.closest("pre");
      const codeEl = pre?.querySelector("code");
      const text = codeEl?.textContent ?? "";

      try {
        await navigator.clipboard.writeText(text);
        copyBtn.textContent = "Copied!";
        copyBtn.dataset.copied = "true";
      } catch {
        copyBtn.textContent = "Failed";
      }

      const existing = timers.get(copyBtn);
      if (existing) clearTimeout(existing);

      timers.set(
        copyBtn,
        setTimeout(() => {
          copyBtn.textContent = "Copy";
          delete copyBtn.dataset.copied;
        }, 1800)
      );
    };

    container.addEventListener("click", handleClick);
    return () => container.removeEventListener("click", handleClick);
  }, []);

  return (
    <div
      ref={containerRef}
      className="mt-6"
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
