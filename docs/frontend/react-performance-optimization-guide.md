---
title: 'React Performance Optimization: Rendering, Memoization, and Profiling'
date: '2026-12-17'
parent: null
order: 8
author: 'Rafiul Refat'
category: 'frontend'
section: 'Frontend'
tags: ['react', 'performance', 'frontend', 'memoization', 'profiling', 'web-vitals']
---

Master React performance optimization by profiling real render bottlenecks, fixing state colocation, using useDeferredValue and code splitting, and knowing when memoization actually helps.

## Measure First with React DevTools Profiler

Premature optimization in React adds cognitive overhead without noticeable speedups. Before wrapping components in `React.memo` or `useMemo`, record a real slow interaction (typing in a filter box, switching tabs, opening a drawer) using the **React DevTools Profiler** and Chrome's **Performance** panel.

Look for two specific signals:

- **Wasted renders**: Expensive subtrees re-rendering on every keystroke even though their props did not meaningfully change.
- **Slow commits**: A single component taking `> 16ms` to render—causing dropped frames and poor **Interaction to Next Paint (INP)**.

## High-Impact Patterns Before Reaching for Memoization

Most React sluggishness comes from **component structure**, not missing `useMemo` hooks.

| Technique | Problem It Solves | Complexity |
| --- | --- | --- |
| **Colocate state** | Typing in an input re-renders an entire page tree | Low (best first move) |
| **Lift content up (`children` prop)** | Wrapper state (hover, scroll, theme) re-renders heavy child trees | Low |
| **`useDeferredValue` / `useTransition`** | Heavy filtered lists lag while typing into a search box | Low |
| **List virtualization** | Rendering 1,000+ DOM rows stalls scroll and layout | Medium |
| **Dynamic `import()` / `next/dynamic`** | Heavy modals, charts, or editors bloat initial First Load JS | Low |

### 1. Colocate State Near Where It Is Used

If only a search bar or modal toggle needs state, move that state into its own small child component instead of keeping it at the top of a page component:

```tsx
// Good: only FilterInput re-renders on every keystroke when isolated,
// or pass heavy static content through `children`.
function InteractiveShell({ children }: { children: React.ReactNode }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div>
      <button type="button" onClick={() => setSidebarOpen((v) => !v)}>
        Toggle Menu
      </button>
      {sidebarOpen && <MobileDrawer />}
      {/* `children` reference is unchanged, so React skips re-rendering it */}
      <main>{children}</main>
    </div>
  );
}
```

### 2. Keep Typing Snappy with `useDeferredValue`

When filtering a large catalog on every keystroke, keep the input controlled synchronously while letting React defer rendering the filtered list so input latency stays near zero:

```tsx
import { useDeferredValue, useMemo, useState } from "react";

export function DocsFilter({ items }: { items: Array<{ id: string; title: string }> }) {
  const [query, setQuery] = useState("");
  const deferredQuery = useDeferredValue(query);

  const filtered = useMemo(() => {
    const q = deferredQuery.trim().toLowerCase();
    if (!q) return items;
    return items.filter((item) => item.title.toLowerCase().includes(q));
  }, [items, deferredQuery]);

  return (
    <div>
      <input
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Filter guides..."
      />
      <ul>
        {filtered.map((item) => (
          <li key={item.id}>{item.title}</li>
        ))}
      </ul>
    </div>
  );
}
```

## When `React.memo`, `useMemo`, and `useCallback` Actually Help

Memoization is not free—it stores previous values in memory and runs shallow comparisons on every render. Use it strategically when:

1. **A child component is genuinely expensive** (complex chart, large table, rich markdown tree) and its parent re-renders frequently with unchanged props (`React.memo` + stable `useCallback` handlers).
2. **A calculation processes thousands of items** (sorting, fuzzy ranking, graph layout) and its inputs rarely change (`useMemo`).
3. **Referential stability is required** for a `useEffect` dependency or a context value object (`useMemo(() => ({ user, logout }), [user, logout])`).

### Common Memoization Mistakes

- Wrapping `React.memo` around a component while still passing a freshly created inline object (`style={{ padding: 8 }}`) or inline arrow function (`onClick={() => select(id)}`) on every parent render—this defeats `React.memo` completely.
- Splitting unrelated state into one giant React Context provider, forcing every consumer in the app to re-render whenever a single field updates. Split contexts by update frequency (for example, `AuthContext` vs. `ModalContext`).

## Eliminate Scroll & Event Re-Renders

Never bind `window.addEventListener("scroll", ...)` directly to `setState(window.scrollY)`—that triggers 60 React re-renders per second. Instead:

- Use CSS (`position: sticky`, CSS scroll-driven animations, `:target-current`) wherever possible.
- For binary UI thresholds (like adding a header shadow past `scrollY > 8`), toggle a `data-scrolled` DOM attribute via a `useRef` inside a `{ passive: true }` scroll listener with zero React re-renders.

## Performance Audit Checklist

- Keep static marketing and documentation UI as **React Server Components** so zero unnecessary JavaScript ships to the browser.
- Lazy-load modals, date pickers, syntax tools, and toast libraries only when the user actually interacts with them.
- Virtualize tables or feeds exceeding ~150 visible rows using `@tanstack/react-virtual`.
- Always profile against a **production build** (`npm run build && npm run start`), because React development mode adds significant extra checks.
