import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import DocArticle from "@/components/docs/DocArticle";
import {
  getAllDocs,
  getDocById,
  getDocPagination,
} from "@/lib/content/repository";

interface DocumentPageProps {
  params: { documentId: string };
}

export function generateStaticParams() {
  return getAllDocs()
    .filter((doc) => !doc.parent)
    .map((doc) => ({ documentId: doc.id }));
}

export async function generateMetadata({
  params: { documentId },
}: DocumentPageProps): Promise<Metadata> {
  const doc = await getDocById(documentId);
  if (!doc) {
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

export default async function DocumentPage({
  params: { documentId },
}: DocumentPageProps) {
  const doc = await getDocById(documentId);
  if (!doc) {
    notFound();
  }

  if (doc.parent) {
    permanentRedirect(doc.href);
  }

  const pagination = getDocPagination(doc.id);
  return <DocArticle doc={doc} pagination={pagination} />;
}
