import { getDocumentContent } from "@/lib/doc";
import Link from "next/link";
import { notFound } from "next/navigation";
import Tag from "./Tag";
import Feedback from "./Feedback";

const ContentDisplay = async ({ docId, documentContent: preloadedDoc }) => {
  const documentContent = preloadedDoc ?? (await getDocumentContent(docId));

  if (!documentContent) {
    notFound();
  }

  const hasMeta =
    documentContent.date || documentContent.author || documentContent.category;

  return (
    <div className="px-4 md:px-8 lg:px-16">
      <article className="prose dark:prose-invert mb-8 max-w-none lg:mb-24">
        <h1 className="text-2xl font-bold md:text-3xl lg:text-4xl">
          {documentContent.title}
        </h1>

        {hasMeta && (
          <div className="mt-2 text-sm text-zinc-600 dark:text-zinc-400 md:text-base">
            {documentContent.date && (
              <span>{`Published on ${documentContent.date}`}</span>
            )}
            {documentContent.author && (
              <>
                <span>{documentContent.date ? " by " : "Published by "}</span>
                <Link
                  href={`/authors/${encodeURIComponent(documentContent.author)}`}
                  className="text-emerald-600 hover:underline dark:text-emerald-400"
                >
                  {documentContent.author}
                </Link>
              </>
            )}
            {documentContent.category && (
              <>
                <span>{" under the "}</span>
                <Link
                  href={`/categories/${encodeURIComponent(documentContent.category)}`}
                  className="text-emerald-600 hover:underline dark:text-emerald-400"
                >
                  {documentContent.category}
                </Link>
                <span>{" category."}</span>
              </>
            )}
          </div>
        )}

        {Array.isArray(documentContent.tags) &&
          documentContent.tags.length > 0 && (
            <div className="not-prose mt-4 flex flex-wrap gap-2">
              {documentContent.tags.map((tag) => (
                <Tag key={tag} tag={tag} />
              ))}
            </div>
          )}

        <div
          className="mt-6"
          dangerouslySetInnerHTML={{ __html: documentContent.contentHTML }}
        />
      </article>

      {/* Feedback from users */}
      <Feedback />
    </div>
  );
};

export default ContentDisplay;
