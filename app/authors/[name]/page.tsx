import type { Metadata } from "next";
import { notFound } from "next/navigation";
import TaxonomyGrid from "@/components/docs/TaxonomyGrid";
import { getAllDocs } from "@/lib/content/repository";
import {
  filterDocsByTaxonomy,
  getTaxonomySummaries,
  resolveTaxonomyDisplayName,
} from "@/lib/content/taxonomy";

interface AuthorPageProps {
  params: { name: string };
}

export function generateStaticParams() {
  const docs = getAllDocs();
  return getTaxonomySummaries(docs, "author").map((item) => ({
    name: item.name,
  }));
}

export function generateMetadata({
  params: { name },
}: AuthorPageProps): Metadata {
  const docs = getAllDocs();
  const displayName = resolveTaxonomyDisplayName(docs, "author", name);
  return {
    title: `Author: ${displayName}`,
    description: `Documentation and articles written by ${displayName} on DevScripts.`,
  };
}

export default function AuthorPage({ params: { name } }: AuthorPageProps) {
  const docs = getAllDocs();
  const matchedDocs = filterDocsByTaxonomy(docs, "author", name);

  if (matchedDocs.length === 0) {
    notFound();
  }

  const displayName = resolveTaxonomyDisplayName(docs, "author", name);
  return <TaxonomyGrid type="author" label={displayName} docs={matchedDocs} />;
}
