import ContentDisplay from "@/components/ContentDisplay";
import { getDocuments } from "@/lib/doc";
import { docFilterByCategory } from "@/lib/docFilter";
import { notFound } from "next/navigation";

export function generateStaticParams() {
  const docs = getDocuments();
  const categories = new Set(docs.map((doc) => doc.category).filter(Boolean));
  return Array.from(categories).map((category) => ({ name: category }));
}

export function generateMetadata({ params: { name } }) {
  const decoded = decodeURIComponent(name);
  return {
    title: `Category: ${decoded} | DevScripts`,
    description: `Documentation under the ${decoded} category on DevScripts.`,
  };
}

export default function CategoriesPage({ params: { name } }) {
  const docs = getDocuments();
  const matchedDocs = docFilterByCategory(docs, name);

  if (matchedDocs.length === 0) {
    notFound();
  }

  return (
    <div>
      <ContentDisplay docId={matchedDocs[0].id} />
    </div>
  );
}
