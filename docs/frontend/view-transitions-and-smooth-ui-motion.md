---
title: 'View Transitions API and GPU-Accelerated Web Animations Guide'
date: '2026-12-30'
parent: null
order: 12
author: 'Rafiul Refat'
category: 'frontend'
section: 'Frontend'
tags: ['frontend', 'css', 'animations', 'view-transitions', 'performance', 'ux']
---

Build silky 60fps web transitions using the View Transitions API, compositor-only CSS transforms, @starting-style entry animations, and prefers-reduced-motion accessibility.

## Why Most Web Animations Feel Janky

Smooth motion depends on what CSS properties you animate. Changing layout properties (`top`, `left`, `width`, `height`, `margin`) forces the browser to recompute layout and repaint pixels on the CPU every single frame—causing stutter on mid-range phones.

Stick to **compositor-only properties** that run directly on the GPU:

| Smooth (GPU Composited) | Avoid Animating (CPU Layout / Paint) |
| --- | --- |
| `transform` (`translate`, `scale`, `rotate`) | `top`, `left`, `right`, `bottom` |
| `opacity` | `width`, `height`, `padding`, `margin` |
| `clip-path` (simple shapes) | `box-shadow` (animate opacity on a pseudo-element instead) |
| `filter` (sparingly) | `border-width`, `font-size`, `background-position` |

## 1. Same-Document View Transitions (`document.startViewTransition`)

The **View Transitions API** lets the browser snapshot the "before" DOM state, apply your DOM update, snapshot the "after" state, and smoothly cross-fade or morph matching elements between them—ideal for theme switches, tab indicators, and filter transitions.

```ts
export function runSmoothUpdate(updateDom: () => void) {
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const doc = document as Document & {
    startViewTransition?: (cb: () => void) => { finished: Promise<void> };
  };

  if (reducedMotion || typeof doc.startViewTransition !== "function") {
    updateDom();
    return;
  }

  doc.startViewTransition(() => {
    updateDom();
  });
}
```

### Morphing Shared Elements Across States

Give a card thumbnail or active pill a unique `view-transition-name` (matching in both old and new states), and the browser automatically animates its size and position seamlessly:

```css
.active-tab-indicator {
  view-transition-name: tab-pill;
}

::view-transition-group(tab-pill) {
  animation-duration: 240ms;
  animation-timing-function: cubic-bezier(0.22, 1, 0.36, 1);
}
```

**Important gotcha**: Never assign the same `view-transition-name` to two simultaneously visible elements on the page—that cancels the transition.

## 2. Pure-CSS Entry & Exit Animations with `@starting-style`

Historically, animating an element from `display: none` (like native `<dialog>` modals or popovers) required awkward `requestAnimationFrame` class hacks. Modern CSS solves this declaratively with **`@starting-style`** and **`transition-behavior: allow-discrete`**:

```css
dialog.modal {
  opacity: 0;
  transform: translateY(8px) scale(0.98);
  transition:
    opacity 200ms ease,
    transform 200ms cubic-bezier(0.22, 1, 0.36, 1),
    display 200ms allow-discrete,
    overlay 200ms allow-discrete;
}

dialog.modal[open] {
  opacity: 1;
  transform: translateY(0) scale(1);
}

@starting-style {
  dialog.modal[open] {
    opacity: 0;
    transform: translateY(8px) scale(0.98);
  }
}
```

Browsers that do not yet support `@starting-style` simply open and close the dialog instantly with zero breakage.

## 3. Respecting `prefers-reduced-motion` Always

Vestibular motion disorders affect millions of users. Wrap decorative transforms, slides, and bounces inside `@media (prefers-reduced-motion: no-preference)`, or disable animations cleanly under `reduce`:

```css
@media (prefers-reduced-motion: reduce) {
  *,
  *::before,
  *::after,
  ::view-transition-group(*),
  ::view-transition-old(*),
  ::view-transition-new(*) {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
  }
}
```

## Motion Design Guidelines for Developer UIs

- Keep micro-interactions crisp (**150–250ms** for buttons/drawers/tabs; **300–500ms** max for full-screen transitions).
- Prefer **ease-out** curves (`cubic-bezier(0.22, 1, 0.36, 1)`) for elements entering view so the UI feels immediately responsive.
- Avoid scattering `will-change: transform` everywhere—it allocates extra GPU texture memory; apply it only briefly on genuinely heavy animated layers.
