---
title: 'JavaScript Monorepos Explained: Workspaces, Turborepo, and Caching'
date: '2026-12-30'
parent: null
order: 20
author: 'Rafiul Refat'
category: 'web development tools'
section: 'Tools & Resources'
tags: ['monorepo', 'turborepo', 'pnpm', 'developer-tools', 'ci-cd', 'architecture']
---

Organize shared UI libraries, API schemas, and multiple apps cleanly in one JavaScript/TypeScript monorepo using pnpm workspaces, Turborepo task pipelines, and remote caching.

## Why Teams Adopt Monorepos (and When to Avoid Them)

When your product spans a marketing site, a web app, an admin dashboard, a backend API, and a shared UI + validation package, splitting them into five separate Git repositories turns a simple field rename into five coordinated PRs, npm package releases, and lockfile bumps.

A **monorepo** houses related apps and internal packages in one repository with **atomic cross-package commits**—so changing a shared Zod schema updates both the API and frontend in a single pull request.

### Monorepo vs. Polyrepo Trade-Offs

| Dimension | Monorepo | Polyrepo |
| --- | --- | --- |
| **Shared Code & Refactoring** | Instant atomic refactors across apps and libraries | Requires versioning, publishing, and upgrading across repos |
| **Dependency Consistency** | Single unified lockfile and aligned TypeScript/ESLint configs | Easy to drift into incompatible library versions |
| **CI Performance** | Fast *if* you use affected-graph task runners & remote caching | Simple per-repo CI out of the box |
| **Access Control** | Everyone typically sees the whole codebase | Fine-grained repository-level permissions |

## Clean Monorepo Folder Layout

Separate deployable applications (`apps/`) from shared internal libraries (`packages/`):

```text
my-platform/
├── apps/
│   ├── web/               # Next.js customer app
│   ├── admin/             # Internal dashboard
│   └── api/               # Node.js / Fastify backend
├── packages/
│   ├── ui/                # Shared React components & design tokens
│   ├── schemas/           # Shared Zod schemas & TypeScript types
│   └── config-tsconfig/   # Shared strict tsconfig presets
├── package.json
├── pnpm-workspace.yaml
└── turbo.json
```

### Configuring `pnpm-workspace.yaml`

```yaml
packages:
  - "apps/*"
  - "packages/*"
```

Inside `apps/web/package.json`, reference sibling packages with `"@myorg/ui": "workspace:*"` so pnpm symlinks them locally with zero npm publishing overhead.

## Speeding Up Builds with Turborepo Pipelines & Remote Caching

Running `npm run build` across 12 packages on every commit gets slow fast. **Turborepo** (or **Nx**) hashes each package's source files, dependencies, and environment variables so unchanged packages finish in milliseconds via **cache replay**.

```json
{
  "$schema": "https://turbo.build/schema.json",
  "tasks": {
    "build": {
      "dependsOn": ["^build"],
      "outputs": [".next/**", "!.next/cache/**", "dist/**"]
    },
    "typecheck": {
      "dependsOn": ["^build"]
    },
    "lint": {},
    "test": {
      "dependsOn": ["^build"]
    }
  }
}
```

- **`^build`**: Tells Turborepo to build a package's *upstream workspace dependencies* first before building the app itself.
- **`--affected` in CI**: Run `turbo run check build --affected` on pull requests to test and build **only** packages touched by the PR and their direct dependents.
- **Remote caching**: Share build artifacts across teammates and GitHub Actions runners so nobody rebuilds the same commit twice.

## Common Monorepo Mistakes to Avoid

1. **Forgetting to declare environment variables in `turbo.json` (`env` / `globalEnv`)**: Otherwise Turborepo serves a cached staging build artifact into a production deploy!
2. **Importing files across packages via relative paths (`../../packages/ui/src/Button`)**: Always import through the package's public name (`@myorg/ui`) and `exports` map to enforce clean module boundaries.
3. **Mixing unrelated projects together**: If two teams share zero code, zero release cadence, and completely different tech stacks, keep them in separate repos—don't adopt monorepo tooling unless you actually share code.
