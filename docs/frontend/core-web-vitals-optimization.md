---
title: 'Core Web Vitals: Optimizing LCP, INP, and CLS'
date: '2026-12-12'
parent: 'html'
order: 2
author: 'Rafiul Refat'
category: 'web development'
tags: ["web performance", "core web vitals", "lcp", "inp", "cls"]
---

## Introduction

**Core Web Vitals** are Google's three user-centric metrics that measure how fast a page **loads**, how quickly it **responds to interaction**, and how **visually stable** it feels. Improving them directly boosts conversion rates, user retention, and search visibility.

## The Three Metrics and Target Thresholds

| Metric | Measures | Good | Needs Improvement | Poor |
| --- | --- | --- | --- | --- |
| **LCP** (Largest Contentful Paint) | Loading speed of the main visible hero text or image | `<= 2.5s` | `2.5s – 4.0s` | `> 4.0s` |
| **INP** (Interaction to Next Paint) | Responsiveness across clicks, taps, and keystrokes | `<= 200ms` | `200ms – 500ms` | `> 500ms` |
| **CLS** (Cumulative Layout Shift) | Unexpected jumping of visible page elements | `<= 0.1` | `0.1 – 0.25` | `> 0.25` |

## 1. Making LCP Fast

The most common LCP killer is hiding the hero image behind client-side JavaScript or accidentally applying `loading="lazy"` to it.

- Render the hero image in initial HTML (SSR/SSG) with explicit `width`, `height`, `sizes`, and `fetchpriority="high"`.
- Serve modern compressed formats (**AVIF** / **WebP**) so a hero banner weighs 35 KB instead of 400 KB.
- Reserve `fetchpriority="high"` for the **one** primary LCP asset—elevating every image creates network contention.

```html
<img
  src="/banner.avif"
  alt="Developer documentation hero"
  width="1200"
  height="800"
  sizes="(max-width: 768px) 100vw, 630px"
  fetchpriority="high"
/>
```

## 2. Keeping INP Snappy (`<= 200ms`)

Poor INP happens when a long JavaScript task blocks the browser's main thread after the user clicks a button or types into a search field.

- **Ship less client JS**: Render static UI on the server and lazy-load modals, charts, and editors with dynamic `import()`.
- **Yield during heavy work**: Break tasks over 50ms into smaller chunks using `scheduler.yield()` (falling back to `setTimeout(0)`).
- **Separate urgent input from heavy rendering**: In React, use `useDeferredValue` or `startTransition` so typing stays instantaneous while filtered lists update smoothly.

```javascript
async function yieldToMain() {
  if ("scheduler" in window && "yield" in window.scheduler) {
    return window.scheduler.yield();
  }
  return new Promise((resolve) => setTimeout(resolve, 0));
}
```

## 3. Eliminating Layout Shifts (CLS)

Layout shifts happen when late-loading content pushes text or buttons downward right as a user tries to click them.

- Always declare `width` and `height` (or CSS `aspect-ratio`) on images, videos, embeds, and ad slots.
- Use `font-display: swap` with metric-compatible fallback fonts (automatic with `next/font`).
- Never inject banners, toolbars, or notices above existing content after hydration—either render them at build time or reserve their exact space ahead of time.
- Use `content-visibility: auto` paired with `contain-intrinsic-block-size` only on **below-the-fold** sections.

## Conclusion

Core Web Vitals boil down to three clean engineering habits: **prioritize your single LCP asset**, **keep the main thread free for user input**, and **reserve space for everything before it loads**. Measure real users alongside Lighthouse so every optimization reflects genuine speed gains.
