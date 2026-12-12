---
title: 'CI/CD Pipelines with GitHub Actions'
date: '2026-12-12'
parent: null
order: 18
author: 'Rafiul Refat'
category: 'web development tools'
section: 'Tools & Resources'
tags: ["ci cd", "github actions", "automation", "devops", "web development tools"]
---

## Introduction

**Continuous Integration (CI)** automatically checks every pull request—running linters, type checks, unit tests, and production builds—so broken code never merges to `main`. **Continuous Deployment (CD)** ships verified commits smoothly to staging or production without manual copy-paste steps.

With **GitHub Actions**, your entire CI pipeline lives right alongside your code inside `.github/workflows/`.

## Anatomy of a Clean CI Workflow

A fast, reliable Node.js / Next.js CI workflow follows four core principles:

1. **Trigger on both `pull_request` and `push` to `main`**.
2. **Cancel stale runs** with `concurrency` so pushing three quick commits doesn't waste runner minutes.
3. **Cache dependencies** (`cache: 'npm'`) and install deterministically with `npm ci`.
4. **Run fast checks first** (`typecheck`, `lint`, `test`) before expensive steps (`build`).

```yaml
name: CI

on:
  push:
    branches: [main]
  pull_request:
    branches: [main]

concurrency:
  group: ci-${{ github.ref }}
  cancel-in-progress: true

jobs:
  verify:
    runs-on: ubuntu-latest
    permissions:
      contents: read

    steps:
      - name: Checkout repository
        uses: actions/checkout@v4

      - name: Setup Node.js
        uses: actions/setup-node@v4
        with:
          node-version: 22
          cache: npm

      - name: Install dependencies
        run: npm ci

      - name: Validate docs, types, lint, and tests
        run: npm run check

      - name: Build production bundle
        run: npm run build
```

## Keeping Pipelines Fast Under 3 Minutes

Slow 15-minute CI pipelines kill developer momentum. Four quick wins keep builds snappy:

| Bottleneck | Fix |
| --- | --- |
| Re-downloading `node_modules` on every run | Enable `cache: npm` in `actions/setup-node` |
| Running independent checks sequentially | Split `lint`, `test`, and `build` into parallel jobs once the suite grows |
| Running full E2E tests on docs-only PRs | Use `paths-ignore` or targeted check scripts for Markdown-only changes |
| Wasting minutes on outdated PR commits | Always configure `concurrency` with `cancel-in-progress: true` |

## GitHub Actions Security Best Practices

1. **Restrict `GITHUB_TOKEN` permissions**: Always set minimal `permissions` (e.g., `contents: read`) at the workflow or job level instead of leaving full write privileges enabled.
2. **Never echo secrets in logs**: Store tokens in GitHub Encrypted Secrets (`${{ secrets.API_KEY }}`), and never pass secrets to untrusted pull requests from forks (`pull_request_target` is especially dangerous if misconfigured).
3. **Pin third-party actions**: For non-official community actions, pin to a full commit SHA rather than a mutable branch tag (`@main`).
4. **Protect `main` with Branch Protection Rules**: Require the `verify` status check to pass before any PR can merge.

## Conclusion

A clean 35-line GitHub Actions workflow catches broken builds, type regressions, and malformed content automatically on every single commit—turning confidence in deployments into a daily habit.
