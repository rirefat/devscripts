import ContentDisplay from "@/components/ContentDisplay";
import { getDocuments } from "@/lib/doc";
import { docFilterByAuthor } from "@/lib/docFilter";
import { notFound } from "next/navigation";

export function generateStaticParams() {
  const docs = getDocuments();
  const authors = new Set(docs.map((doc) => doc.author).filter(Boolean));
  return Array.from(authors).map((author) => ({ name: author }));
}

export function generateMetadata({ params: { name } }) {
  const decoded = decodeURIComponent(name);
  return {
    title: `Author: ${decoded} | DevScripts`,
    description: `Articles written by ${decoded} on DevScripts.`,
  };
}

export default function AuthorPage({ params: { name } }) {
  const docs = getDocuments();
  const matchedDocs = docFilterByAuthor(docs, name);

  if (matchedDocs.length === 0) {
    notFound();
  }

  return (
    <div>
      <ContentDisplay docId={matchedDocs[0].id} />
    </div>
  );
}
