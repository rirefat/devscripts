import { Inter } from "next/font/google";
import "./globals.css";
import { getDocuments } from "@/lib/doc";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Suspense } from "react";
import Loading from "./loading";
import Guides from "@/components/Guides";
import { Toaster } from "sonner";

const inter = Inter({ subsets: ["latin"] });

export const metadata = {
  title: "DevScripts - The Developer’s Notebook",
  description:
    "Comprehensive programming content and web development documentation for developers.",
};

const colorSchemeInitScript = `try{var s=localStorage.getItem("color-scheme");if(s==="light"||s==="dark"){document.querySelector('meta[name="color-scheme"]').content=s;}}catch(e){}`;

export default function RootLayout({ children }) {
  const allDocuments = getDocuments();

  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <meta name="color-scheme" content="light dark" />
        <script dangerouslySetInnerHTML={{ __html: colorSchemeInitScript }} />
      </head>
      <body
        className={`${inter.className} min-h-screen bg-white text-zinc-900 antialiased dark:bg-dark dark:text-zinc-100`}
      >
        <div className="h-full lg:ml-72 xl:ml-80">
          <Suspense fallback={<Loading />}>
            {/* Header Section */}
            <Header docs={allDocuments} />

            {/* Main Section */}
            <div className="relative px-4 pt-14 sm:px-6 lg:px-8">
              <main className="flex-auto py-12">
                {/* Green Top Overlay */}
                <div className="absolute inset-0 -z-10 mx-0 max-w-none overflow-hidden">
                  <div className="absolute left-1/2 top-0 ml-[-38rem] h-[25rem] w-[81.25rem] dark:[mask-image:linear-gradient(white,transparent)]">
                    <div className="absolute inset-0 bg-gradient-to-r from-[#36b49f] to-[#DBFF75] opacity-40 [mask-image:radial-gradient(farthest-side_at_top,white,transparent)] dark:from-[#36b49f]/30 dark:to-[#DBFF75]/30 dark:opacity-100"></div>
                  </div>
                </div>

                {children}

                {/* Guides section */}
                <Guides />
              </main>

              {/* Footer section */}
              <Footer />
            </div>
          </Suspense>
        </div>
        <Toaster />
      </body>
    </html>
  );
}
