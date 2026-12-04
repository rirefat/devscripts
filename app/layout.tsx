import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { Suspense } from "react";
import { Toaster } from "sonner";
import "./globals.css";
import { siteConfig } from "@/config/site";
import { getNavSections, getSearchIndex } from "@/lib/content/repository";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import Guides from "@/components/docs/Guides";
import Loading from "./loading";

const inter = Inter({ subsets: ["latin"], display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(siteConfig.url),
  title: {
    default: `${siteConfig.name} — ${siteConfig.tagline}`,
    template: `%s | ${siteConfig.name}`,
  },
  description: siteConfig.description,
  openGraph: {
    type: "website",
    siteName: siteConfig.name,
    title: `${siteConfig.name} — ${siteConfig.tagline}`,
    description: siteConfig.description,
    url: siteConfig.url,
    images: [
      { url: "/banner.png", width: 1600, height: 1280, alt: siteConfig.name },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: `${siteConfig.name} — ${siteConfig.tagline}`,
    description: siteConfig.description,
    images: ["/banner.png"],
  },
};

const colorSchemeInitScript = `try{var s=localStorage.getItem("color-scheme");if(s==="light"||s==="dark"){document.querySelector('meta[name="color-scheme"]').content=s;}}catch(e){}`;

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const navSections = getNavSections();
  const searchIndex = getSearchIndex();

  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <meta name="color-scheme" content="light dark" />
        <script dangerouslySetInnerHTML={{ __html: colorSchemeInitScript }} />
      </head>
      <body
        className={`${inter.className} min-h-screen bg-white text-zinc-900 antialiased dark:bg-dark dark:text-zinc-100`}
      >
        <Suspense fallback={<Loading />}>
          <Header navSections={navSections} searchIndex={searchIndex} />

          <div className="pt-14 lg:pl-72 xl:pl-80">
            <div className="relative px-4 sm:px-6 lg:px-8">
              <main className="flex-auto py-10 lg:py-12">
                {/* Ambient Green Top Overlay */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 -z-10 mx-0 max-w-none overflow-hidden"
                >
                  <div className="absolute left-1/2 top-0 ml-[-38rem] h-[25rem] w-[81.25rem] dark:[mask-image:linear-gradient(white,transparent)]">
                    <div className="absolute inset-0 bg-gradient-to-r from-[#36b49f] to-[#DBFF75] opacity-40 [mask-image:radial-gradient(farthest-side_at_top,white,transparent)] dark:from-[#36b49f]/30 dark:to-[#DBFF75]/30 dark:opacity-100" />
                  </div>
                </div>

                {children}

                <Guides />
              </main>

              <Footer />
            </div>
          </div>
        </Suspense>
        <Toaster />
      </body>
    </html>
  );
}
