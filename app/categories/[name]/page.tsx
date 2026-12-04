import type { Metadata } from "next";
import { notFound } from "next/navigation";
import TaxonomyGrid from "@/components/docs/TaxonomyGrid";
import { getAllDocs } from "@/lib/content/repository";
import {
  filterDocsByTaxonomy,
  getTaxonomySummaries,
  resolveTaxonomyDisplayName,
} from "@/lib/content/taxonomy";

interface CategoryPageProps {
  params: { name: string };
}

export function generateStaticParams() {
  const docs = getAllDocs();
  return getTaxonomySummaries(docs, "category").map((item) => ({
    name: item.slug,
  }));
}

export function generateMetadata({
  params: { name },
}: CategoryPageProps): Metadata {
  const docs = getAllDocs();
  const displayName = resolveTaxonomyDisplayName(docs, "category", name);
  return {
    title: `Category: ${displayName}`,
    description: `Explore all DevScripts articles under the ${displayName} category.`,
  };
}

export default function CategoryPage({ params: { name } }: CategoryPageProps) {
  const docs = getAllDocs();
  const matchedDocs = filterDocsByTaxonomy(docs, "category", name);

  if (matchedDocs.length === 0) {
    notFound();
  }

  const displayName = resolveTaxonomyDisplayName(docs, "category", name);
  return <TaxonomyGrid type="category" label={displayName} docs={matchedDocs} />;
}
