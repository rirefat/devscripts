import Image from "next/image";
import Link from "next/link";
import { siteConfig } from "@/config/site";

export default function Logo() {
  return (
    <Link
      aria-label={`${siteConfig.name} Home`}
      href="/"
      className="inline-flex shrink-0 items-center"
    >
      <Image
        src="/logo-full.png"
        alt={siteConfig.name}
        className="h-auto w-36 xl:w-40"
        width={160}
        height={41}
        sizes="(min-width: 1280px) 160px, 144px"
      />
    </Link>
  );
}
