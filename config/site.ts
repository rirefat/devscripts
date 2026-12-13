export interface FeaturedGuide {
  title: string;
  description: string;
  href: string;
}

export interface MainNavItem {
  label: string;
  href: string;
  matchPrefix?: string;
}

export const SIDEBAR_SECTION_ORDER = [
  "Getting Started",
  "Frontend",
  "Backend",
  "Databases",
  "System Design",
  "AI",
  "DevOps & Cloud",
  "Security",
  "Testing & QA",
  "Tools & Resources",
  "Community",
] as const;

export const siteConfig = {
  name: "DevScripts",
  tagline: "The Developer’s Notebook",
  description:
    "Meticulously crafted programming guides, reference notes, and practical web development documentation for modern developers.",
  url: process.env.NEXT_PUBLIC_SITE_URL || "https://devscripts.vercel.app",
  github: {
    repoUrl: "https://github.com/rirefat/devscripts",
    branch: "main",
    docsPath: "docs",
  },
  author: {
    name: "Rafiul Refat",
    url: "https://github.com/rirefat",
  },
  mainNav: [
    { label: "Home", href: "/" },
    { label: "Docs", href: "/docs", matchPrefix: "/docs" },
    {
      label: "Frontend",
      href: "/categories/frontend",
      matchPrefix: "/categories/frontend",
    },
    {
      label: "Backend",
      href: "/categories/backend",
      matchPrefix: "/categories/backend",
    },
    {
      label: "AI",
      href: "/categories/ai",
      matchPrefix: "/categories/ai",
    },
    {
      label: "Resources",
      href: "/docs/frontend-resources",
      matchPrefix: "/docs/frontend-resources",
    },
    {
      label: "Contribute",
      href: "/docs/contribution-guidelines",
      matchPrefix: "/docs/contribution-guidelines",
    },
  ] satisfies MainNavItem[],
  featuredGuides: [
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
  ] satisfies FeaturedGuide[],
} as const;

export function getEditDocUrl(relativeFilePath: string): string {
  const { repoUrl, branch, docsPath } = siteConfig.github;
  return `${repoUrl}/edit/${branch}/${docsPath}/${relativeFilePath}`;
}
