<div align="center">

<img src="public/logo-full.png" alt="DevScripts logo" width="260" />

# DevScripts

**The Developer’s Notebook** — practical programming guides, reference notes, and web development documentation for modern developers.

[![Next.js](https://img.shields.io/badge/Next.js-14.2-black?logo=next.js)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=black)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-3.4-38B2AC?logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![PRs Welcome](https://img.shields.io/badge/PRs-welcome-brightgreen.svg)](#contributing)

[Live site](https://devscripts.vercel.app) · [Read the docs](https://devscripts.vercel.app/docs) · [Report a bug](https://github.com/rirefat/devscripts/issues) · [Contribute](#contributing)

</div>

---

## Table of Contents

- [About](#about)
- [Features](#features)
- [Tech Stack](#tech-stack)
- [Content Library](#content-library)
- [Getting Started](#getting-started)
- [Available Scripts](#available-scripts)
- [Project Structure](#project-structure)
- [How It Works](#how-it-works)
- [Configuration](#configuration)
- [Deployment](#deployment)
- [Contributing](#contributing)
- [Code of Conduct](#code-of-conduct)
- [Support & Contact](#support--contact)

## About

DevScripts is a statically generated documentation platform built with the Next.js App Router. Every article is plain Markdown in the [`docs/`](docs) directory. At build time each file is validated against a typed frontmatter schema, rendered to HTML with syntax highlighting, indexed for search, and prerendered as a static page.

You can add a new guide without touching application code: write a Markdown file, run the checks, and open a pull request.

## Features

- **Markdown-first content.** Articles live in `docs/`, can be nested in folders, and support GitHub Flavored Markdown (tables, task lists, strikethrough, autolinks).
- **Fully static output.** Every doc, category, tag, and author page is prerendered with `generateStaticParams`, so pages are fast and cheap to host.
- **Instant `⌘K` / `Ctrl+K` search.** A weighted client-side search ranks matches by title, heading, tag, category, and excerpt, using a static JSON index served from `/search-index.json`.
- **Automatic table of contents.** `##` and `###` headings become a sticky "On this page" sidebar on desktop and an inline ToC on mobile.
- **Two-level doc hierarchy.** Parent and child articles (`/docs/<parent>/<child>`) with breadcrumbs and previous/next pagination.
- **Taxonomy pages.** Pages are generated automatically for every category (`/categories/<name>`), tag (`/tags/<name>`), and author (`/authors/<name>`).
- **Developer-friendly reading.** Syntax highlighting, copy-to-clipboard code blocks, reading-time estimates, and "Edit this page on GitHub" links.
- **Light and dark themes.** Responsive layout down to 360px, accessible focus states, and support for `prefers-reduced-motion`.
- **SEO ready.** Per-page metadata, a generated `sitemap.xml` and `robots.txt`, and a configurable canonical site URL.
- **Production hardening.** Security headers (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`), immutable caching for static assets, AVIF/WebP image optimization, and `console.*` stripped from production builds.
- **Quality gates.** Content validation, strict TypeScript, ESLint, and unit tests, all run by a single `npm run check`.

## Tech Stack

| Layer | Technology |
| --- | --- |
| Framework | [Next.js 14](https://nextjs.org/) (App Router, React Server Components) |
| UI | [React 18](https://react.dev/), [Tailwind CSS 3](https://tailwindcss.com/), `@tailwindcss/typography`, [React Icons](https://react-icons.github.io/react-icons/), [Sonner](https://sonner.emilkowal.ski/) (toasts) |
| Language | [TypeScript 5](https://www.typescriptlang.org/) (strict mode) |
| Content pipeline | [gray-matter](https://github.com/jonschlinkert/gray-matter), [remark](https://github.com/remarkjs/remark), `remark-gfm`, `remark-rehype`, `rehype-slug`, `rehype-highlight`, `rehype-stringify` |
| Validation | [Zod 4](https://zod.dev/) frontmatter schema |
| Quality | ESLint (`next/core-web-vitals`), Node.js built-in test runner (`node:test`) |
| Hosting | [Vercel](https://vercel.com/) (any Node.js host that runs Next.js also works) |

## Content Library

The knowledge base currently holds **76 articles** organized into sidebar sections:

| Section | Example topics |
| --- | --- |
| Getting Started | Introduction |
| Frontend | HTML, CSS, SCSS, JavaScript, React, Next.js, UI component libraries |
| Backend | Node.js architecture & event loop, REST API design |
| Databases | Data modeling, querying, and storage guides |
| System Design | Scalability and architecture fundamentals |
| AI | 16 guides on AI and LLM engineering topics |
| DevOps & Cloud | Deployment, CI/CD, and infrastructure guides |
| Security | XSS, CSRF, SQL injection, HTTPS/TLS, and certificate lifecycle |
| Testing & QA | E2E testing with Playwright, API & contract testing, accessibility & performance testing in CI/CD |
| Tools & Resources | Git commands, npm packages, frontend resources |
| Community | Contribution guidelines |

## Getting Started

### Prerequisites

| Tool | Version | Notes |
| --- | --- | --- |
| [Node.js](https://nodejs.org/) | **22.18+** (current LTS recommended) | `validate:docs` and `test` import TypeScript files directly through Node's built-in type stripping, which needs Node 22.18+ or 23.6+. |
| npm | 10+ | Bundled with Node.js. The repository ships a `package-lock.json`. |
| Git | Any recent version | |

### Installation

```bash
# 1. Clone the repository
git clone https://github.com/rirefat/devscripts.git
cd devscripts

# 2. Install dependencies (uses the lockfile for reproducible installs)
npm ci

# 3. Start the development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Edits to Markdown files in `docs/` and to source files reload automatically.

### Production Build

```bash
npm run build   # validate, compile, and prerender every route into .next/
npm run start   # serve the production build on http://localhost:3000
```

## Available Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Starts the Next.js development server with hot reload. |
| `npm run build` | Creates an optimized production build and prerenders all static routes. |
| `npm run start` | Serves the production build. Run `build` first. |
| `npm run lint` | Runs ESLint with the `next/core-web-vitals` rule set. |
| `npm run typecheck` | Type-checks the whole project with `tsc --noEmit`. |
| `npm run validate:docs` | Validates every Markdown file in `docs/`: frontmatter schema, slug format, unique IDs, parent depth, no body H1s, and closed code fences. |
| `npm test` | Runs the unit test suite in `tests/` with the Node.js test runner. |
| `npm run check` | Runs `validate:docs`, `typecheck`, `lint`, and `test` in sequence. **Run this before every PR.** |

## Project Structure

```text
devscripts/
├── app/                        # Next.js App Router
│   ├── layout.tsx              # Root layout: header, sidebar, theme, metadata
│   ├── page.tsx                # Landing page
│   ├── docs/
│   │   ├── page.tsx            # Docs index
│   │   └── [documentId]/
│   │       ├── page.tsx        # Top-level article  → /docs/<id>
│   │       └── [subDocumentId]/page.tsx  # Child article → /docs/<parent>/<id>
│   ├── categories/[name]/      # Category listing pages
│   ├── tags/[name]/            # Tag listing pages
│   ├── authors/[name]/         # Author listing pages
│   ├── search-index.json/      # Static JSON search index route
│   ├── sitemap.ts · robots.ts  # SEO routes
│   └── error.tsx · loading.tsx · not-found.tsx
├── components/
│   ├── layout/                 # Header, Sidebar, Footer, Logo, ThemeToggle
│   ├── docs/                   # Article, ToC, Breadcrumbs, Pagination, code-block enhancer, feedback
│   └── search/                 # ⌘K command search dialog
├── lib/
│   ├── content/
│   │   ├── schema.ts           # Zod frontmatter schema and slug rules
│   │   ├── markdown.ts         # remark/rehype rendering, ToC, reading time
│   │   ├── repository.ts       # Loads, indexes, and caches all docs
│   │   └── taxonomy.ts         # Category, tag, and author helpers
│   └── search/engine.ts        # Weighted search ranking
├── config/site.ts              # Site metadata, navigation, featured guides, sidebar order
├── docs/                       # 📚 All Markdown articles (nested folders allowed)
├── hooks/                      # Reusable React hooks (e.g. useDebounce)
├── types/                      # Shared TypeScript types
├── scripts/validate-docs.mjs   # Content validator
├── tests/                      # Unit tests (node:test)
├── public/                     # Static assets (logo, banner, icons)
├── next.config.mjs             # Security headers, caching, image settings
├── tailwind.config.js · typography.js · postcss.config.mjs
└── tsconfig.json               # Strict TS config with the "@/*" path alias
```

## How It Works

```text
docs/**/*.md
   │  gray-matter: split frontmatter and body
   ▼
lib/content/schema.ts       → Zod validates and normalizes frontmatter (dates, tags, defaults)
   ▼
lib/content/markdown.ts     → remark-gfm → rehype-slug → rehype-highlight → HTML + ToC headings
   ▼
lib/content/repository.ts   → builds the in-memory index: nav tree, sidebar sections,
                              pagination, taxonomy, search documents (cached in production)
   ▼
app/**/page.tsx             → generateStaticParams prerenders every doc and taxonomy page
app/search-index.json       → force-static JSON consumed by the ⌘K search dialog
```

- **Routing.** A file's name without `.md` is its unique `id`. Docs with `parent: null` are served at `/docs/<id>`, and children at `/docs/<parent>/<id>`. The folder layout inside `docs/` is for organization only and does not change URLs.
- **Sidebar sections.** Each doc's sidebar section comes from its `section` field. If `section` is missing, it is inferred from `category`. Sections are ordered by `SIDEBAR_SECTION_ORDER` in `config/site.ts`.

## Configuration

### Environment Variables

The app needs no environment variables to run locally. In production, set:

| Variable | Required | Default | Purpose |
| --- | --- | --- | --- |
| `NEXT_PUBLIC_SITE_URL` | Recommended | `https://devscripts.vercel.app` | Canonical base URL for metadata, `sitemap.xml`, and `robots.txt`. |

For local overrides, create a `.env.local` file. It is already git-ignored:

```bash
NEXT_PUBLIC_SITE_URL=http://localhost:3000
```

### Site Settings

Edit [`config/site.ts`](config/site.ts) to change:

- Site name, tagline, and description
- Top navigation links (`mainNav`)
- Featured guides on the landing page (`featuredGuides`)
- Sidebar section order (`SIDEBAR_SECTION_ORDER`)
- The GitHub repository, branch, and docs path behind "Edit this page" links

## Deployment

### Vercel (recommended)

1. Import the repository in the [Vercel dashboard](https://vercel.com/new).
2. Keep the detected **Next.js** framework preset. The build command is `npm run build` and the output directory is `.next`.
3. Set `NEXT_PUBLIC_SITE_URL` to your production domain.
4. Deploy. Every push to `main` triggers a production deployment, and pull requests get preview deployments.

### Self-hosting

```bash
npm ci
npm run build
NODE_ENV=production npm run start   # listens on port 3000 (override with PORT=8080)
```

Run it behind a reverse proxy (such as Nginx or Caddy) that handles TLS, or with a process manager such as PM2 or systemd.

### Recommended CI pipeline

Run the same gates in CI as you do locally:

```yaml
- run: npm ci
- run: npm run check
- run: npm run build
```

## Contributing

Contributions of every size are welcome, from fixing a typo to writing a new in-depth guide or improving the platform. The complete handbook is published on the site at [**Contribution Guidelines**](https://devscripts.vercel.app/docs/contribution-guidelines) (source: [`docs/contribution-guidelines.md`](docs/contribution-guidelines.md)). The essentials are below.

### Ways to Contribute

- **Write a new guide** on frontend, backend, databases, system design, AI, DevOps, security, testing, or tooling.
- **Improve an existing article.** Clarify explanations, update outdated APIs, fix broken links, or add runnable examples.
- **Report bugs or inaccuracies.** [Open an issue](https://github.com/rirefat/devscripts/issues) with steps to reproduce or the URL of the affected article.
- **Enhance the platform.** UI/UX, accessibility, performance, and test coverage improvements.

> 💡 For large changes, such as new features, structural refactors, or a new content section, please open an issue first so the approach can be discussed before you invest time.

### Development Workflow

```bash
# 1. Fork the repo on GitHub, then clone your fork
git clone https://github.com/<your-username>/devscripts.git
cd devscripts
git remote add upstream https://github.com/rirefat/devscripts.git

# 2. Sync with upstream and create a focused branch
git checkout main
git fetch upstream && git merge upstream/main
git checkout -b docs/add-graphql-guide

# 3. Install, develop, and verify
npm ci
npm run dev
npm run check && npm run build

# 4. Commit using Conventional Commits and push
git commit -m "docs(backend): add GraphQL schema design guide"
git push -u origin docs/add-graphql-guide
```

Then open a pull request against `main` on `rirefat/devscripts`.

### Branch Naming

| Prefix | Use for | Example |
| --- | --- | --- |
| `docs/` | New or updated articles | `docs/add-docker-networking-guide` |
| `feat/` | New platform features | `feat/keyboard-shortcuts-modal` |
| `fix/` | Bug, layout, or broken-link fixes | `fix/mobile-table-overflow` |
| `perf/` | Performance work | `perf/sidebar-filter-rendering` |
| `refactor/` | Internal cleanup without behavior changes | `refactor/content-repository` |
| `test/` · `chore/` | Tests, tooling, dependencies | `chore/bump-next` |

### Commit Messages

Follow [Conventional Commits](https://www.conventionalcommits.org/): `<type>(<optional scope>): <imperative summary>`

| Type | Purpose |
| --- | --- |
| `docs` | Articles, examples, typo fixes |
| `feat` | New features or UI capabilities |
| `fix` | Bug fixes in code, styling, or docs links |
| `perf` | Performance or bundle-size improvements |
| `refactor` | Restructuring without user-facing change |
| `test` | Adding or updating tests |
| `chore` | Build scripts, dependencies, tooling |

```text
docs(security): add guide on preventing XSS, CSRF, and SQL injection
fix: preserve sticky table of contents on tall articles
perf: defer toast library loading until feedback submission
```

### Writing a New Article

1. Create a Markdown file in `docs/`, optionally inside a topic folder such as `docs/backend/graphql-schema-design.md`.
2. The filename is the article's **id**. It must match `^[a-zA-Z0-9_-]+$` (use lowercase kebab-case) and must be **unique across the whole `docs/` tree**.
3. Start the file with frontmatter:

```yaml
---
title: 'Designing GraphQL Schemas'   # required — rendered as the page <h1>
date: '2026-12-15'                   # YYYY-MM-DD or null
parent: null                         # or a parent doc id, e.g. 'javascript' (max depth: 2)
order: 10                            # sort position within its section/parent (lower first)
author: 'Your Name'                  # links to /authors/<name>
category: 'backend'                  # links to /categories/<category>
section: 'Backend'                   # sidebar section; inferred from category if omitted
tags: ['graphql', 'api-design', 'backend']   # 3–6 lowercase keywords
---
```

Valid `section` values: `Getting Started`, `Frontend`, `Backend`, `Databases`, `System Design`, `AI`, `DevOps & Cloud`, `Security`, `Testing & QA`, `Tools & Resources`, `Community`.

#### Markdown Rules

These rules are enforced by `npm run validate:docs`:

- ❌ **No `#` (H1) headings in the body.** The frontmatter `title` is the page's only H1. Use `##` for sections and `###` for subsections.
- ❌ **No hand-written table of contents.** It is generated from your headings.
- ✅ **Give every code fence a language** (`ts`, `bash`, `json`, `sql`, …) and **close every fence**.
- ✅ **Use GFM tables** for comparisons. They scroll horizontally on small screens.

#### Writing Quality

- Open with context: what the topic is, why it matters, and what the reader will learn.
- Go from mental model to implementation, then cover pitfalls, edge cases, and best practices.
- Explain trade-offs, including when *not* to use a pattern or tool.
- Keep examples realistic, modern, and runnable. Explain *why* they work, not just *what* they do.
- Write original content. Cite official docs, RFCs, or papers in a closing `## References` section.

### Code Contributions

If your PR touches `app/`, `components/`, `lib/`, `config/`, or `tests/`:

- **Strict TypeScript.** Don't use `any`, `@ts-ignore`, or suppressed errors.
- **Server Components by default.** Add `"use client"` only when browser state, events, or DOM APIs are required.
- **Preserve static generation.** Routes must stay prerendered, so don't add request-time dynamic behavior without discussing it first.
- **Theme and responsiveness.** Verify light *and* dark themes at mobile (360px), tablet, and desktop widths.
- **Accessibility.** Use semantic HTML, add `aria-label` to icon-only controls, keep focus rings visible, and respect `prefers-reduced-motion`.
- **Tests.** Add or update tests in `tests/` when you change parsing, rendering, taxonomy, or search behavior.

### Pull Request Checklist

Before you request a review, confirm that:

- [ ] The PR is focused on a single article, feature, or fix.
- [ ] New or edited articles follow the frontmatter schema, heading rules, and writing guidelines.
- [ ] `npm run check` passes with no errors.
- [ ] `npm run build` completes successfully.
- [ ] The PR description explains **what** changed and **why**, and links related issues (e.g. `Closes #42`).
- [ ] UI changes include screenshots for light and dark themes and for mobile and desktop widths.

### Review Process

Maintainers review for technical accuracy, clarity, formatting consistency, and code quality. Address feedback by pushing new commits to the same branch. Once approved, the PR is merged into `main` and deployed automatically.

## Code of Conduct

DevScripts is a welcoming, inclusive community for developers at every experience level. All contributors and maintainers are expected to:

- Be respectful, patient, and constructive in issues, discussions, and reviews.
- Critique ideas and code, never people.
- Help newcomers feel comfortable asking questions and making their first open-source contribution.

Harassment or disrespectful behavior is not tolerated. Report concerns to the maintainer through GitHub.

## Support & Contact

- 🐛 **Bugs and content errors:** [GitHub Issues](https://github.com/rirefat/devscripts/issues)
- 💬 **Questions and ideas:** open an issue labeled `question` or `enhancement`
- 👤 **Maintainer:** [Rafiul Refat (@rirefat)](https://github.com/rirefat)

If DevScripts helps you, please consider giving the repository a ⭐. It helps other developers find it.

<div align="center">

Built with ❤️ for developers, by developers.

</div>
