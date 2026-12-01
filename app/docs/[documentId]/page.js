import ContentDisplay from "@/components/ContentDisplay";
import { getDocumentContent, getDocuments } from "@/lib/doc";
import { notFound } from "next/navigation";

export function generateStaticParams() {
  const docs = getDocuments();
  return docs
    .filter((doc) => !doc.parent)
    .map((doc) => ({ documentId: doc.id }));
}

export async function generateMetadata({ params: { documentId } }) {
  const doc = await getDocumentContent(documentId);
  if (!doc) {
    return { title: "Not Found | DevScripts" };
  }
  return {
    title: `${doc.title} | DevScripts`,
    description: `${doc.title} — DevScripts developer documentation.`,
  };
}

export default async function Document({ params: { documentId } }) {
  const doc = await getDocumentContent(documentId);
  if (!doc) {
    notFound();
  }

  return <ContentDisplay documentContent={doc} />;
}
