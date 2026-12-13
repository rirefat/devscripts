---
title: 'Automated Accessibility and Performance Testing in CI/CD'
date: '2026-12-13'
parent: null
order: 5
author: 'Rafiul Refat'
category: 'testing'
section: 'Testing & QA'
tags: ['testing', 'accessibility', 'performance', 'lighthouse', 'axe', 'ci-cd']
---

Prevent accessibility regressions and slow page loads automatically by integrating axe-core WCAG audits, Lighthouse CI budgets, and Core Web Vitals checks into your pull-request pipeline.

## Why Quality Budgets Belong in CI

Accessibility bugs (missing labels, low contrast, broken keyboard traps) and performance regressions (accidental 400 kB icon bundle imports, unoptimized hero images) rarely happen all at once—they sneak in one pull request at a time. Automating checks in CI catches regressions in minutes while the author still has full context.

## Automated Accessibility Testing with Playwright + `axe-core`

Automated tools like `axe-core` detect roughly 30%–50% of WCAG 2.1 AA violations instantly (color contrast, missing alt text, unlabeled icon buttons, duplicate IDs, invalid ARIA roles, heading hierarchy skips).

```ts
import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

const KEY_ROUTES = ["/", "/docs", "/docs/introduction"];

for (const route of KEY_ROUTES) {
  test(`no WCAG 2.1 AA violations on ${route}`, async ({ page }) => {
    await page.goto(route);

    const results = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
      .analyze();

    expect(results.violations).toEqual([]);
  });
}
```

### What Automation Cannot Catch (Check Manually Too)

Automated scanners verify syntax and contrast, not human usability. Complement CI scans with a 2-minute keyboard pass on major UI changes:

- Tab through the entire page—is the focus ring always clearly visible and never hidden behind a fixed header?
- Can every modal, drawer, and dropdown be opened, navigated, and closed (`Escape`) with keyboard alone?
- Does the layout remain readable without horizontal scrolling down to `320px` width or `200%` browser zoom?

## Enforcing Performance Budgets with Lighthouse CI

**Lighthouse CI (`@lhci/cli`)** builds your production app, runs headless Chrome audits across key URLs, and fails the pull request if Core Web Vitals or asset budgets slip beyond your thresholds:

| Metric | Good Target | What It Measures |
| --- | --- | --- |
| **LCP** (Largest Contentful Paint) | `<= 2.5 s` | How fast the main hero content renders |
| **INP** (Interaction to Next Paint) | `<= 200 ms` | How responsively UI reacts to taps, clicks, and typing |
| **CLS** (Cumulative Layout Shift) | `<= 0.1` | Visual stability while fonts, images, and UI load |
| **Total JS Transfer Size** | `<= 150 kB` (content sites) | Initial JavaScript parse and hydration cost |

```json
{
  "ci": {
    "collect": {
      "startServerCommand": "npm run start",
      "url": [
        "http://127.0.0.1:3000/",
        "http://127.0.0.1:3000/docs"
      ],
      "numberOfRuns": 3
    },
    "assert": {
      "assertions": {
        "categories:performance": ["error", { "minScore": 0.9 }],
        "categories:accessibility": ["error", { "minScore": 0.95 }],
        "categories:seo": ["error", { "minScore": 0.95 }],
        "cumulative-layout-shift": ["error", { "maxNumericValue": 0.1 }],
        "largest-contentful-paint": ["warn", { "maxNumericValue": 2500 }]
      }
    }
  }
}
```

## Avoiding Flaky Performance CI Checks

- **Run `numberOfRuns: 3` (median aggregation)**: Single Lighthouse runs vary due to shared CI runner CPU noise; taking the median stabilizes scores.
- **Audit the production build (`next build && next start`)**, never `next dev`, which includes unminified HMR overhead.
- **Assert deterministic size budgets strictly (`error`)** (JS bundle size, image weights, CLS, accessibility violations) and use `warn` for noisy timing metrics on shared CI hardware.
