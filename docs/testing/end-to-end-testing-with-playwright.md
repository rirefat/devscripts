---
title: 'End-to-End Testing with Playwright: Patterns and Best Practices'
date: '2026-12-13'
parent: null
order: 3
author: 'Rafiul Refat'
category: 'testing'
section: 'Testing & QA'
tags: ['testing', 'playwright', 'e2e', 'qa', 'automation', 'frontend']
---

Write fast, reliable, flake-free End-to-End (E2E) browser tests with Playwright using accessible locators, auto-waiting assertions, auth state reuse, and trace debugging.

## Why Playwright Stands Out for Modern E2E Testing

Playwright runs real Chromium, Firefox, and WebKit browser engines in parallel with built-in **auto-waiting**, isolated browser contexts per test, and rich visual **Trace Viewer** replays—eliminating most of the timing headaches that plagued older Selenium test suites.

## Choose Resilient User-Facing Locators

The number one cause of brittle E2E tests is coupling assertions to fragile CSS classes or deep DOM nesting (`div > ul > li:nth-child(2) > button`). Query elements the same way real users and assistive technologies find them:

| Priority | Locator Method | Example |
| --- | --- | --- |
| **1 (Best)** | `getByRole` | `page.getByRole("button", { name: "Get Started" })` |
| **2** | `getByLabel` / `getByPlaceholder` | `page.getByLabel("Search documentation")` |
| **3** | `getByText` | `page.getByText("All Documentation")` |
| **4 (Fallback)** | `getByTestId` | `page.getByTestId("pricing-tier-pro")` |

Using `getByRole` delivers a hidden bonus: if your button lacks an accessible label or uses a clickable `<div>`, your test catches the accessibility bug immediately.

## Writing a Clean, Deterministic E2E Test

Always use Playwright's **web-first assertions** (`await expect(locator).toBeVisible()`), which automatically retry until the condition holds or the timeout expires—never use manual `page.waitForTimeout(2000)` sleeps:

```ts
import { test, expect } from "@playwright/test";

test("visitors can search documentation and open an article", async ({ page }) => {
  await page.goto("/");

  await page.getByRole("button", { name: "Search documentation" }).click();
  const searchInput = page.getByRole("searchbox", { name: "Search documentation" });
  await searchInput.fill("Docker");

  const firstResult = page.getByRole("option").first();
  await expect(firstResult).toContainText(/Docker/i);
  await firstResult.click();

  await expect(page).toHaveURL(/\/docs\/docker-for-web-developers/);
  await expect(page.getByRole("heading", { level: 1 })).toContainText(/Docker/i);
});
```

## Reuse Authenticated State Across Tests

Logging in through the UI before every single test wastes minutes of CI time. Instead, run **one** setup project that signs in, saves cookies/storage to `.auth/user.json`, and loads that storage state into every subsequent test context in milliseconds:

```ts
// playwright.config.ts excerpt
export default defineConfig({
  use: {
    baseURL: "http://127.0.0.1:3000",
    trace: "on-first-retry",
    screenshot: "only-on-failure",
  },
  projects: [
    { name: "setup", testMatch: /.*\.setup\.ts/ },
    {
      name: "chromium",
      use: { storageState: ".auth/user.json" },
      dependencies: ["setup"],
    },
  ],
});
```

## Debugging CI Failures Instantly with Traces

Configure `trace: "on-first-retry"` and upload `playwright-report/` as a GitHub Actions artifact on failure. When a CI test fails, opening the trace file lets you scrub through DOM snapshots, network requests, console logs, and click coordinates for every single step—no more guessing why a test failed only in headless Linux.

## Best Practices for Fast E2E Suites

- **Keep E2E focused on critical user journeys** (auth, search, navigation, checkout); cover exhaustive edge cases with fast unit and integration tests.
- **Test mobile and desktop viewports** by adding a mobile device project (`devices["Pixel 7"]` or `devices["iPhone 14"]`) for key flows like mobile navigation drawers and modals.
- **Isolate test data**: Create unique records per test or reset state cleanly so tests can safely run with `fullyParallel: true`.
