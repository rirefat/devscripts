import type { Metadata } from "next";
import { notFound } from "next/navigation";
import DocArticle from "@/components/docs/DocArticle";
import {
  getAllDocs,
  getDocById,
  getDocPagination,
  getDocSummaryById,
} from "@/lib/content/repository";

interface SubDocumentPageProps {
  params: { documentId: string; subDocumentId: string };
}

export function generateStaticParams() {
  return getAllDocs()
    .filter((doc) => Boolean(doc.parent))
    .map((doc) => ({
      documentId: doc.parent as string,
      subDocumentId: doc.id,
    }));
}

export async function generateMetadata({
  params: { documentId, subDocumentId },
}: SubDocumentPageProps): Promise<Metadata> {
  const doc = await getDocById(subDocumentId);
  if (!doc || doc.parent !== documentId) {
    return { title: "Document Not Found" };
  }

  return {
    title: doc.title,
    description: doc.excerpt,
    alternates: { canonical: doc.href },
    openGraph: {
      type: "article",
      title: doc.title,
      description: doc.excerpt,
      url: doc.href,
      ...(doc.date ? { publishedTime: doc.date } : {}),
      ...(doc.tags.length > 0 ? { tags: doc.tags } : {}),
    },
  };
}

export default async function SubDocumentPage({
  params: { documentId, subDocumentId },
}: SubDocumentPageProps) {
  const doc = await getDocById(subDocumentId);
  if (!doc || doc.parent !== documentId) {
    notFound();
  }

  const parentSummary = getDocSummaryById(documentId);
  const pagination = getDocPagination(doc.id);

  return (
    <DocArticle
      doc={doc}
      parentDoc={
        parentSummary
          ? {
              id: parentSummary.id,
              title: parentSummary.title,
              href: parentSummary.href,
            }
          : null
      }
      pagination={pagination}
    />
  );
}
