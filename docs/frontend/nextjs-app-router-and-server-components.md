---
title: 'Next.js App Router and React Server Components'
date: '2026-12-11'
parent: 'nextjs'
order: 1
author: 'Rafiul Refat'
category: 'frontend'
tags: ["nextjs", "react server components", "app router", "frontend"]
---

## Introduction

The **Next.js App Router** shifts the default mental model of React web apps from *"ship all components to the browser"* to **"render on the server by default, and hydrate only the interactive islands."**

Understanding the boundary between **Server Components** and **Client Components** is the key to building blazing-fast, SEO-friendly Next.js applications with tiny JavaScript bundles.

## Server Components vs. Client Components

In the `app/` directory, **every component is a Server Component by default** unless the file begins with the `"use client"` directive.

| Capability | Server Component (Default) | Client Component (`"use client"`) |
| --- | --- | --- |
| Ships component JS to the browser? | **No (0 KB client JS)** | Yes (bundled & hydrated) |
| Direct DB / filesystem / secret access | Yes | No |
| React hooks (`useState`, `useEffect`) | No | Yes |
| Browser APIs (`window`, `localStorage`, events) | No | Yes |
| `async` component body (`await fetch(...)`) | Yes | No |

## Pushing `"use client"` Down to the Leaves

A common mistake is putting `"use client"` at the top of an entire layout or page just because a search bar or theme toggle needs `useState`. Doing so forces every child component and imported library into the client JavaScript bundle.

Instead, keep pages and layouts as **Server Components**, fetch or compute data on the server, and pass only minimal serializable props down to small, focused `"use client"` leaves:

```tsx
// app/docs/[id]/page.tsx — Server Component (0 KB client JS)
import { getDocById } from "@/lib/content/repository";
import CopyButton from "@/components/CopyButton"; // Small "use client" island

export default async function DocPage({ params }: { params: { id: string } }) {
  const doc = await getDocById(params.id);

  return (
    <article>
      <h1>{doc.title}</h1>
      <CopyButton text={doc.href} />
      <div dangerouslySetInnerHTML={{ __html: doc.contentHTML }} />
    </article>
  );
}
```

## Special File Conventions in the App Router

| File | Purpose |
| --- | --- |
| `layout.tsx` | Shared persistent UI shell that preserves state across child navigations |
| `page.tsx` | Unique UI for a route segment |
| `loading.tsx` | Automatic React `<Suspense>` fallback while async server data streams in |
| `error.tsx` | Scoped error boundary (`"use client"`) with recovery via `reset()` |
| `not-found.tsx` | Custom 404 UI triggered when a route calls `notFound()` |
| `route.ts` | Web-standard HTTP API endpoint (`GET`, `POST`, etc.) |

## Static Generation (`generateStaticParams`) + Streaming

- **Pre-render known routes at build time** with `generateStaticParams()` for instant CDN responses on documentation, blogs, and product pages.
- **Deduplicate server data calls** across `generateMetadata()` and `page.tsx` by wrapping data loaders in React's `cache()` function so the database or filesystem is queried only once per request.
- **Stream slow sections independently** by wrapping non-critical async components in `<Suspense fallback={<Skeleton />}>` instead of blocking the entire initial HTML response.

## Conclusion

When you default to Server Components, push `"use client"` down to tiny interactive leaves, deduplicate loaders with `cache()`, and pre-render static paths with `generateStaticParams()`, Next.js App Router delivers exceptional Core Web Vitals out of the box.
