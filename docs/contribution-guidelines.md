---
title: 'Contribution Guidelines'
date: '2026-12-12'
parent: null
order: 9999
author: 'Rafiul Refat'
category: null
section: 'Community'
tags: ['contributing', 'documentation', 'open-source', 'guidelines']
---

Welcome to **DevScripts**! We appreciate your interest in making this developer knowledge base more accurate, comprehensive, and enjoyable to use. Whether you are fixing a typo, publishing an in-depth technical guide, or improving the web platform itself, this guide walks you through everything you need to contribute smoothly.

## Ways to Contribute

You do not need to write complex code to make a meaningful impact. Valuable contributions include:

- **Writing new technical guides** across Frontend, Backend, AI, Developer Tools, or Software Engineering fundamentals.
- **Improving existing articles** by clarifying explanations, updating outdated APIs, fixing broken links, or adding runnable examples.
- **Reporting bugs or inaccuracies** by opening a GitHub issue with clear reproduction steps or the affected article URL.
- **Enhancing the platform** through UI/UX improvements, accessibility fixes, performance optimizations, or test coverage.

## Project Overview

Before making changes, it helps to know how the repository is organized:

| Path | Purpose |
| --- | --- |
| `docs/` | All Markdown documentation articles (supports nested folders for organization). |
| `config/site.ts` | Site metadata, top navigation items, featured guides, and sidebar section order. |
| `lib/content/` | Frontmatter Zod schema (`schema.ts`), Markdown rendering pipeline (`markdown.ts`), taxonomy helpers, search ranking, and repository loader (`repository.ts`). |
| `app/` | Next.js App Router pages, layouts, static route generation, sitemap, and search index route. |
| `components/` | Reusable layout, documentation, and search UI components. |
| `scripts/validate-docs.mjs` | Automated validator for frontmatter, slugs, heading hierarchy, parent depth, and code fences. |
| `tests/` | Unit tests for frontmatter parsing, Markdown rendering, taxonomy filtering, and search ranking. |

## Local Development Setup

### Prerequisites

- **Node.js 20+** (recommended LTS) and **npm**
- **Git** configured with your GitHub account

### Getting Started Locally

1. **Fork the repository** on GitHub at [github.com/rirefat/devscripts](https://github.com/rirefat/devscripts).

2. **Clone your fork** and move into the project directory:

   ```bash
   git clone https://github.com/<your-username>/devscripts.git
   cd devscripts
   ```

3. **Add the upstream remote** so you can stay in sync with the main repository:

   ```bash
   git remote add upstream https://github.com/rirefat/devscripts.git
   ```

4. **Install dependencies:**

   ```bash
   npm install
   ```

5. **Start the local development server:**

   ```bash
   npm run dev
   ```

   Open `http://localhost:3000` in your browser to preview your changes live.

6. **Sync before starting new work:**

   ```bash
   git checkout main
   git fetch upstream
   git merge upstream/main
   ```

## Contributing Documentation Content

DevScripts renders Markdown files directly from the `docs/` directory at build time. Every article is statically generated, indexed for instant `⌘K` search, and paired with an automatic sticky **"On this page"** table of contents.

### File Naming & URL Routing

- Place new articles inside `docs/` (for example, `docs/docker-basics.md` or inside a subfolder such as `docs/ai/prompt-engineering.md`).
- The **filename without `.md`** becomes the document's unique `id` (slug).
- Slugs must match `^[a-zA-Z0-9_-]+$` — use lowercase **kebab-case** (for example, `rest-api-design.md`, `react-server-components.md`).
- Document IDs must be **globally unique** across the entire `docs/` tree, even across different subfolders.
- URLs are determined by the `parent` frontmatter field:
  - Top-level article (`parent: null`) → `/docs/<id>`
  - Sub-article (`parent: "javascript"`) → `/docs/javascript/<id>`
- Maximum hierarchy depth is **2 levels** (a child document cannot itself be referenced as a `parent`).

### Frontmatter Reference

Every Markdown file must begin with a valid YAML frontmatter block validated by Zod (`lib/content/schema.ts`):

| Field | Type | Required | Description |
| --- | --- | --- | --- |
| `title` | `string` | **Yes** | Article title displayed as the page `<h1>`, sidebar label, and SEO title. Must be non-empty. |
| `date` | `string` (`YYYY-MM-DD`) or `null` | Recommended | Publication or last significant update date (e.g., `'2026-12-12'`). |
| `parent` | `string` or `null` | No (default `null`) | Parent document `id` if this is a sub-article (e.g., `'nextjs'`), or `null` for a standalone guide. |
| `order` | `number` | No (default last) | Controls sort position within its sidebar section or parent group. Lower numbers appear first. |
| `author` | `string` or `null` | Recommended | Author display name (automatically linked to `/authors/<name>`). |
| `category` | `string` or `null` | Recommended | Primary topic category (e.g., `'frontend'`, `'backend'`, `'databases'`, `'system design'`, `'ai'`, `'devops'`, `'security'`, `'testing'`). Links to `/categories/<category>`. |
| `section` | `string` or `null` | Recommended | Sidebar section group. Valid built-in sections are listed below; if omitted, DevScripts infers it from `category`. |
| `tags` | `string[]` | Recommended | 3–6 concise, lowercase keywords for discovery and search (automatically trimmed and deduplicated). |

#### Built-in Sidebar Sections

The sidebar renders sections in the following order (configured in `config/site.ts`):

1. `Getting Started`
2. `Frontend`
3. `Backend`
4. `Databases`
5. `System Design`
6. `AI`
7. `DevOps & Cloud`
8. `Security`
9. `Testing & QA`
10. `Tools & Resources`
11. `Community`

If `section` is omitted, DevScripts automatically maps categories like `frontend`, `javascript`, and `web development` to **Frontend**, `backend` to **Backend**, `databases` to **Databases**, `system design` to **System Design**, `ai` to **AI**, `devops`/`cloud` to **DevOps & Cloud**, `security` to **Security**, `testing`/`qa` to **Testing & QA**, and `tools`/`resources` to **Tools & Resources**.

### Article Templates

#### Standalone Guide Example

```yaml
---
title: 'Designing Resilient REST APIs'
date: '2026-12-12'
parent: null
order: 12
author: 'Your Name'
category: 'backend'
section: 'Backend'
tags: ['rest', 'api-design', 'backend', 'http']
---
```

#### Nested Sub-Article Example

```yaml
---
title: 'Next.js Caching & Revalidation Patterns'
date: '2026-12-12'
parent: 'nextjs'
order: 3
author: 'Your Name'
category: 'frontend'
section: 'Frontend'
tags: ['nextjs', 'caching', 'performance', 'app-router']
---
```

### Markdown & Formatting Rules

To keep every page visually consistent and pass automated validation:

1. **Do not use `# ` (H1) headings in the body.** DevScripts renders the frontmatter `title` as the single `<h1>` element on the page. Start your body sections with `## ` and subsections with `### `.
2. **Do not manually write a Table of Contents.** DevScripts automatically extracts `##` and `###` headings into the sticky **"On this page"** sidebar and mobile inline ToC.
3. **Always specify a language on fenced code blocks** (such as `ts`, `tsx`, `js`, `bash`, `json`, `sql`, `python`, `css`, or `yaml`) so syntax highlighting and the copy-code toolbar work cleanly.
4. **Always close every code fence.** Unclosed triple-backtick fences will fail `npm run validate:docs`.
5. **Use GitHub Flavored Markdown (GFM) tables** for comparisons, trade-offs, and reference matrices—tables automatically wrap in a horizontally scrollable container on small screens.
6. **Keep examples self-contained and accurate.** Prefer realistic, modern snippets over contrived pseudocode, and explain *why* an approach works rather than only pasting syntax.

### Editorial & Writing Quality Guidelines

Great DevScripts articles are practical, clear, and respectful of the reader's time:

- **Lead with context:** Open with 1–2 concise paragraphs explaining what the topic is, why it matters in real projects, and what the reader will learn.
- **Progress logically:** Move from core mental models to practical implementation, then cover pitfalls, edge cases, and best practices.
- **Explain trade-offs:** When recommending a pattern or tool, mention when *not* to use it.
- **Keep paragraphs scannable:** Use short paragraphs, bulleted checklists, comparison tables, and clear headings.
- **Original work & attribution:** Write original explanations in your own words. Never copy-paste proprietary or copyrighted tutorials. Cite official documentation, RFCs, or papers in a final `## References` section when relevant.

## Contributing Code & UI Improvements

If your pull request modifies application code (`app/`, `components/`, `lib/`, `config/`, or `tests/`), please follow these engineering conventions:

- **TypeScript strictness:** Keep all code strictly typed without `any` shortcuts or suppressed compiler errors.
- **Server Components by default:** Only add `"use client"` when a component genuinely requires browser state, event handlers, or DOM APIs. Keep client bundles lean.
- **Performance first:** Avoid unnecessary client-side re-renders on scroll/input, avoid eager prefetch storms on large link lists, and preserve static generation (`○` / `●`) across routes.
- **Theme & responsiveness:** Every UI change must look great in both **light and dark themes** and across mobile (`360px`), tablet, and desktop viewports.
- **Accessibility:** Use semantic HTML elements, descriptive `aria-label` attributes on icon-only controls, visible focus rings, and respect `prefers-reduced-motion`.
- **Testing:** Add or update unit tests in `tests/` whenever you change parsing, rendering, taxonomy, or search behavior.

## Validation & Quality Checks

Before committing or opening a Pull Request, run the full verification suite locally:

| Command | What It Checks |
| --- | --- |
| `npm run validate:docs` | Validates all Markdown files in `docs/` (frontmatter schema, slugs, unique IDs, parent depth, H1 check, code fences). |
| `npm run typecheck` | Runs TypeScript (`tsc --noEmit`) across the entire project. |
| `npm run lint` | Runs ESLint with Next.js core-web-vitals rules. |
| `npm test` | Executes the Node.js unit test suite in `tests/`. |
| `npm run check` | Runs all four checks above in sequence (`validate:docs`, `typecheck`, `lint`, `test`). |
| `npm run build` | Builds the full production bundle and statically prerenders every route. |

At minimum, always verify that these two commands pass with zero errors:

```bash
npm run check
npm run build
```

## Git Workflow & Commit Conventions

### Branch Naming

Create a focused branch from an up-to-date `main` branch using a descriptive prefix:

- `docs/<topic>` — adding or updating documentation (e.g., `docs/add-docker-networking-guide`)
- `feat/<feature>` — adding a new platform feature (e.g., `feat/keyboard-shortcuts-modal`)
- `fix/<issue>` — fixing a bug or layout issue (e.g., `fix/mobile-table-overflow`)
- `perf/<area>` — performance optimizations (e.g., `perf/sidebar-filter-rendering`)
- `refactor/<area>` — internal code cleanup without behavior changes

```bash
git checkout -b docs/add-graphql-guide
```

### Commit Messages

Follow the **Conventional Commits** format so project history stays clean and easy to read:

```text
<type>: <concise imperative summary>

- Optional bullet detailing key changes or reasoning
```

Common commit types:

- `docs`: Documentation articles, examples, typos, or guides
- `feat`: New application feature or UI capability
- `fix`: Bug fix in code, styling, or broken documentation links
- `perf`: Performance or bundle-size optimization
- `refactor`: Code restructuring without changing user-facing behavior
- `test`: Adding or updating unit tests
- `chore`: Build scripts, dependencies, or tooling updates

Examples:

```bash
git commit -m "docs: add guide on designing resilient REST APIs"
git commit -m "fix: preserve sticky table of contents on tall articles"
git commit -m "perf: defer toast library loading until feedback submission"
```

## Submitting a Pull Request

1. **Push your branch** to your fork:

   ```bash
   git push -u origin docs/add-graphql-guide
   ```

2. **Open a Pull Request** against the `main` branch of `rirefat/devscripts`.

3. **Write a clear PR description** that includes:
   - What changed and why.
   - Links to any related GitHub issues (e.g., `Closes #42`).
   - Screenshots or short screen recordings for visual or responsive UI changes (both light and dark themes if applicable).

4. **Confirm your pre-PR checklist:**
   - [ ] Changes are focused on a single article, feature, or fix.
   - [ ] New articles follow the frontmatter schema, heading rules (`##`/`###`), and writing guidelines.
   - [ ] `npm run check` passes with zero errors or warnings.
   - [ ] `npm run build` completes cleanly.

### What to Expect During Review

- Maintainers review PRs for technical accuracy, clarity, formatting consistency, and code quality.
- Feedback is meant to be constructive and collaborative—feel free to ask questions or discuss trade-offs directly in the PR thread.
- Push follow-up commits to the same branch to address review comments; once approved, your PR will be merged into `main`.

## Community & Code of Conduct

DevScripts is a welcoming, inclusive learning community for developers at every experience level. We expect all contributors and reviewers to:

- Be respectful, patient, and constructive in issues, discussions, and pull request reviews.
- Focus critiques on ideas, documentation clarity, and code—never on individuals.
- Help newcomers feel comfortable asking questions and making their first open-source contribution.

Thank you for helping make **DevScripts** a better resource for developers everywhere!
