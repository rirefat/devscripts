import type { Metadata } from "next";
import { notFound } from "next/navigation";
import TaxonomyGrid from "@/components/docs/TaxonomyGrid";
import { getAllDocs } from "@/lib/content/repository";
import {
  filterDocsByTaxonomy,
  getTaxonomySummaries,
  resolveTaxonomyDisplayName,
} from "@/lib/content/taxonomy";

interface TagPageProps {
  params: { name: string };
}

export function generateStaticParams() {
  const docs = getAllDocs();
  return getTaxonomySummaries(docs, "tag").map((item) => ({
    name: item.slug,
  }));
}

export function generateMetadata({ params: { name } }: TagPageProps): Metadata {
  const docs = getAllDocs();
  const displayName = resolveTaxonomyDisplayName(docs, "tag", name);
  return {
    title: `Tag: #${displayName}`,
    description: `Browse DevScripts articles tagged with ${displayName}.`,
  };
}

export default function TagPage({ params: { name } }: TagPageProps) {
  const docs = getAllDocs();
  const matchedDocs = filterDocsByTaxonomy(docs, "tag", name);

  if (matchedDocs.length === 0) {
    notFound();
  }

  const displayName = resolveTaxonomyDisplayName(docs, "tag", name);
  return <TaxonomyGrid type="tag" label={displayName} docs={matchedDocs} />;
}
