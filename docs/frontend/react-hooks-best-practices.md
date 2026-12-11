---
title: 'React Hooks Patterns and Common Pitfalls'
date: '2026-12-11'
parent: 'react'
order: 3
author: 'Rafiul Refat'
category: 'frontend'
tags: ["react", "hooks", "frontend", "best practices"]
---

## Introduction

**React Hooks** let functional components manage local state, synchronize with external systems, and share reusable logic cleanly. Yet a handful of recurring mistakes—especially overusing `useEffect` and storing derived state—cause unnecessary re-renders, subtle race conditions, and messy code.

This guide highlights the practical patterns that keep React components fast, predictable, and easy to reason about.

## 1. Derive Values Instead of Syncing State with `useEffect`

If a value can be calculated from existing props or state, **compute it directly during render** instead of creating extra state and updating it inside `useEffect`.

```jsx
// Avoid: redundant state + extra render cycle
const [filtered, setFiltered] = useState([]);
useEffect(() => {
  setFiltered(items.filter((item) => item.active));
}, [items]);

// Better: derive directly during render
const filtered = useMemo(
  () => items.filter((item) => item.active),
  [items]
);
```

## 2. Clean Up Side Effects and Prevent Race Conditions

Every subscription, event listener, timer, or async fetch inside `useEffect` needs a cleanup function so stale requests from previous renders never overwrite newer UI state:

```jsx
useEffect(() => {
  const controller = new AbortController();

  async function loadProfile() {
    try {
      const res = await fetch(`/api/users/${userId}`, {
        signal: controller.signal,
      });
      const data = await res.json();
      setProfile(data);
    } catch (err) {
      if (err.name !== "AbortError") {
        setError(err.message);
      }
    }
  }

  loadProfile();
  return () => controller.abort();
}, [userId]);
```

## 3. Choosing the Right Hook at a Glance

| Hook | Use When | Avoid When |
| --- | --- | --- |
| `useState` | Simple, independent UI state (modals, inputs, toggles) | Value can be computed from existing props/state |
| `useReducer` | Multiple related fields transitioning together | Single boolean or string state |
| `useRef` | DOM node refs, timer IDs, values that should **not** trigger re-renders | Storing data displayed directly in JSX |
| `useEffect` | Synchronizing with external systems (DOM APIs, WebSockets, subscriptions) | Transforming data or handling button click events |
| `useMemo` / `useCallback` | Preserving reference stability for memoized children or expensive calculations | Wrapping trivial primitives everywhere prematurely |
| `useDeferredValue` | Keeping inputs responsive while rendering heavy filtered lists | Simple fast updates that complete in < 5ms |

## 4. Extract Reusable Logic into Custom Hooks

When two components share stateful behavior—like debouncing, media queries, or keyboard shortcuts—extract a small custom hook prefixed with `use`:

```jsx
import { useEffect, useState } from "react";

export function useMediaQuery(query) {
  const [matches, setMatches] = useState(false);

  useEffect(() => {
    const media = window.matchMedia(query);
    setMatches(media.matches);

    const listener = (event) => setMatches(event.matches);
    media.addEventListener("change", listener);
    return () => media.removeEventListener("change", listener);
  }, [query]);

  return matches;
}
```

## 5. Never Lie to the Dependency Array

Always include every reactive value read inside `useEffect`, `useMemo`, or `useCallback` in its dependency array. If a dependency causes unwanted re-runs, fix the design—use functional state updates (`setCount((c) => c + 1)`), move static objects outside the component, or hold mutable callbacks in a ref.

## Conclusion

The cleanest React code uses **fewer** `useEffect` calls, derives computed values directly during render, cancels stale async effects cleanly, and encapsulates shared behaviors inside focused custom hooks.
