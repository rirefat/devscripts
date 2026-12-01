"use client";

import Image from "next/image";
import Link from "next/link";
import Search from "./Search";

export default function ResponsiveSearch({ docs }) {
  return (
    <div className="flex flex-1 items-center gap-3">
      <Link aria-label="Home" href="/" className="shrink-0">
        <Image
          src="/logo.png"
          alt="DevScripts"
          className="h-auto w-12 object-cover"
          width={120}
          height={120}
          priority
        />
      </Link>
      <Search docs={docs} isMobile />
    </div>
  );
}
