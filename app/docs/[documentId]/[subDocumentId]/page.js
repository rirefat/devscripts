import ContentDisplay from "@/components/ContentDisplay";
import { getDocumentContent, getDocuments } from "@/lib/doc";
import { notFound } from "next/navigation";

export function generateStaticParams() {
  const docs = getDocuments();
  return docs
    .filter((doc) => doc.parent)
    .map((doc) => ({
      documentId: doc.parent,
      subDocumentId: doc.id,
    }));
}

export async function generateMetadata({ params: { documentId, subDocumentId } }) {
  const doc = await getDocumentContent(subDocumentId);
  if (!doc || doc.parent !== documentId) {
    return { title: "Not Found | DevScripts" };
  }
  return {
    title: `${doc.title} | DevScripts`,
    description: `${doc.title} — DevScripts developer documentation.`,
  };
}

export default async function SubDocument({
  params: { documentId, subDocumentId },
}) {
  const doc = await getDocumentContent(subDocumentId);
  if (!doc || doc.parent !== documentId) {
    notFound();
  }

  return <ContentDisplay documentContent={doc} />;
}
