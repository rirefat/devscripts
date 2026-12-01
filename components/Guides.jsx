"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";

const GUIDES = [
  {
    title: "Introduction",
    description:
      "Discover our comprehensive documentation and tutorials to kickstart your learning journey.",
    href: "/docs/introduction",
  },
  {
    title: "Frontend Resources",
    description:
      "Explore curated web development tools, tutorials, and guides for all levels.",
    href: "/docs/frontend-resources",
  },
  {
    title: "Git Commands",
    description:
      "Learn essential Git commands with practical examples to streamline version control.",
    href: "/docs/git-commands",
  },
  {
    title: "Contribution Guidelines",
    description:
      "Follow our guidelines to ensure valuable, consistent, and aligned contributions.",
    href: "/docs/contribution-guidelines",
  },
];

const Guides = () => {
  const pathName = usePathname();
  const showGuides =
    pathName.startsWith("/docs") ||
    pathName.startsWith("/authors") ||
    pathName.startsWith("/categories") ||
    pathName.startsWith("/tags");

  if (!showGuides) {
    return null;
  }

  return (
    <div className="my-16 px-4 sm:px-6 lg:px-8 xl:max-w-none">
      <h2
        id="guides"
        className="scroll-mt-24 text-lg font-semibold text-zinc-900 dark:text-white"
      >
        Guides
      </h2>
      <div className="not-prose mt-4 grid grid-cols-1 gap-8 border-t border-zinc-900/5 pt-10 dark:border-white/5 sm:grid-cols-2 xl:grid-cols-4">
        {GUIDES.map((guide) => (
          <div key={guide.href}>
            <h3 className="text-sm font-semibold text-zinc-900 dark:text-white">
              {guide.title}
            </h3>
            <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
              {guide.description}
            </p>
            <p className="mt-4">
              <Link
                className="inline-flex items-center gap-1 text-sm font-medium text-emerald-600 transition hover:text-emerald-500 dark:text-emerald-400 dark:hover:text-emerald-300"
                href={guide.href}
              >
                <span>Read more</span>
                <Image
                  width={20}
                  height={20}
                  alt=""
                  aria-hidden="true"
                  src="/rightArrow.svg"
                  className="h-4 w-4 dark:invert"
                />
              </Link>
            </p>
          </div>
        ))}
      </div>
    </div>
  );
};

export default Guides;
