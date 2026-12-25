---
title: 'Modern CSS Layout: Container Queries, Subgrid, and :has() Guide'
date: '2026-12-25'
parent: null
order: 9
author: 'Rafiul Refat'
category: 'frontend'
section: 'Frontend'
tags: ['css', 'frontend', 'container-queries', 'subgrid', 'responsive-design']
---

Build truly reusable responsive components with modern CSS Container Queries, CSS Subgrid, and the :has() relational selector—eliminating fragile viewport breakpoints and layout hacks.

## Why Viewport Media Queries Alone Break Component Reuse

Viewport `@media (min-width: 768px)` queries force components to guess how much space they have based on the *browser window* rather than their *actual parent slot*. A `PricingCard` or `ArticleCard` that looks great inside a wide main column can look crushed when dropped into a 320px sidebar—even on a 1920px desktop monitor.

Modern CSS gives us **component-driven layout primitives** that are Baseline Widely Available across all evergreen browsers.

## 1. Container Queries (`@container`)

Container queries let a component adapt directly to the width of its parent container, regardless of where it is mounted on the page.

```css
/* Step 1: Mark the wrapper as an inline-size query container */
.card-slot {
  container-type: inline-size;
  container-name: card;
}

/* Step 2: Style descendants based on the container's width */
.article-card {
  display: grid;
  gap: 1rem;
}

@container card (inline-size >= 28rem) {
  .article-card {
    grid-template-columns: 11rem 1fr;
    align-items: center;
  }
}
```

### Container Query Rules to Remember

- **Always use `container-type: inline-size`** (not `size`), unless the container has a fixed explicit height—`size` prevents the element from growing vertically with its content.
- **Query descendants, never the container itself**: You cannot style `.card-slot` inside `@container card (...)`; style `.article-card` inside it.
- **Use container query units (`cqi`, `cqw`)** inside `clamp()` for fluid component typography that scales smoothly with the card's own width: `font-size: clamp(1rem, 0.85rem + 1.5cqi, 1.35rem);`.

## 2. Aligning Sibling Cards with CSS Subgrid

When a row of cards has titles of different lengths, card footers and badges often misalign horizontally—even inside a CSS Grid—because each card's inner layout is independent. **CSS Subgrid** lets child cards inherit their parent grid's row tracks so every header, body, and CTA button lines up across the entire row:

```css
.card-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 17rem), 1fr));
  gap: 1.5rem;
}

.card {
  display: grid;
  /* Span 3 implicit rows (title, description, footer) and inherit parent row sizing */
  grid-row: span 3;
  grid-template-rows: subgrid;
  row-gap: 0.75rem;
}
```

Every card in the same row now shares identical title height, body height, and aligned footer baselines—with zero fixed heights or JavaScript measurement loops.

## 3. Content-Aware Styling with `:has()`

The `:has()` pseudo-class acts as a parent and previous-sibling selector, letting layouts adapt automatically to what content is actually present:

```css
/* Switch card to a 2-column layout only when an image thumbnail is present */
.feed-item:has(> img) {
  display: grid;
  grid-template-columns: 6rem 1fr;
  gap: 1rem;
}

/* Highlight an entire form field group when its input is invalid */
.form-field:has(input:user-invalid) label {
  color: #dc2626;
}
```

## Comparing When to Use Each Tool

| CSS Feature | Solves | Replaces |
| --- | --- | --- |
| **`@container` queries** | Reusable components adapting to sidebar vs. main slot widths | Duplicate `.card--compact` modifier classes & JS `ResizeObserver` |
| **`grid-template-rows: subgrid`** | Cross-card alignment of headers, excerpts, and footers | Hardcoded `min-height` hacks and misaligned card grids |
| **`:has()` selector** | Styling containers based on child presence or input states | Extra boolean React wrapper classes (`hasImage`, `hasError`) |
| **`@media` queries** | Page-level chrome, input type (`pointer: coarse`), user prefs (`prefers-reduced-motion`) | Still the right tool for viewport & user-preference rules |

## Practical Migration Tip

Start adopting these incrementally on new components: wrap reusable grid slots with `container-type: inline-size`, align multi-part card rows with `subgrid`, and reserve `@media` queries for top-level page shells and device/accessibility preferences.
