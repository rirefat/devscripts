import ContentDisplay from "@/components/ContentDisplay";
import { getDocuments } from "@/lib/doc";
import { docFilterByTag } from "@/lib/docFilter";
import { notFound } from "next/navigation";

export function generateStaticParams() {
  const docs = getDocuments();
  const tags = new Set(
    docs.flatMap((doc) => (Array.isArray(doc.tags) ? doc.tags : []))
  );
  return Array.from(tags).map((tag) => ({ name: tag }));
}

export function generateMetadata({ params: { name } }) {
  const decoded = decodeURIComponent(name);
  return {
    title: `Tag: ${decoded} | DevScripts`,
    description: `Documentation tagged with ${decoded} on DevScripts.`,
  };
}

export default function TagsPage({ params: { name } }) {
  const docs = getDocuments();
  const matchedDocs = docFilterByTag(docs, name);

  if (matchedDocs.length === 0) {
    notFound();
  }

  return (
    <div>
      <ContentDisplay docId={matchedDocs[0].id} />
    </div>
  );
}
