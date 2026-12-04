import Image from "next/image";
import Link from "next/link";
import { siteConfig } from "@/config/site";

export default function Logo() {
  return (
    <div className="hidden lg:block">
      <Link
        aria-label={`${siteConfig.name} Home`}
        href="/"
        className="inline-flex items-center"
      >
        <Image
          src="/logo-full.png"
          alt={siteConfig.name}
          className="h-auto w-44"
          width={250}
          height={64}
          priority
        />
      </Link>
    </div>
  );
}
