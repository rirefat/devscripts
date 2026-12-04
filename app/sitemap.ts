import type { MetadataRoute } from "next";
import { siteConfig } from "@/config/site";
import { getAllDocs } from "@/lib/content/repository";
import { getTaxonomySummaries } from "@/lib/content/taxonomy";

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = siteConfig.url.replace(/\/$/, "");
  const docs = getAllDocs();
  const categories = getTaxonomySummaries(docs, "category");
  const tags = getTaxonomySummaries(docs, "tag");
  const authors = getTaxonomySummaries(docs, "author");

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${baseUrl}/`, changeFrequency: "weekly", priority: 1.0 },
    { url: `${baseUrl}/docs`, changeFrequency: "weekly", priority: 0.9 },
  ];

  const docRoutes: MetadataRoute.Sitemap = docs.map((doc) => ({
    url: `${baseUrl}${doc.href}`,
    ...(doc.date ? { lastModified: new Date(doc.date) } : {}),
    changeFrequency: "monthly",
    priority: doc.parent ? 0.75 : 0.85,
  }));

  const taxonomyRoutes: MetadataRoute.Sitemap = [
    ...categories.map((item) => ({
      url: `${baseUrl}/categories/${encodeURIComponent(item.slug)}`,
      changeFrequency: "monthly" as const,
      priority: 0.6,
    })),
    ...tags.map((item) => ({
      url: `${baseUrl}/tags/${encodeURIComponent(item.slug)}`,
      changeFrequency: "monthly" as const,
      priority: 0.5,
    })),
    ...authors.map((item) => ({
      url: `${baseUrl}/authors/${encodeURIComponent(item.name)}`,
      changeFrequency: "monthly" as const,
      priority: 0.5,
    })),
  ];

  return [...staticRoutes, ...docRoutes, ...taxonomyRoutes];
}
