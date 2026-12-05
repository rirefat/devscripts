import Image from "next/image";
import Link from "next/link";
import { siteConfig } from "@/config/site";

interface LogoProps {
  compact?: boolean;
}

export default function Logo({ compact = false }: LogoProps) {
  if (compact) {
    return (
      <Link
        aria-label={`${siteConfig.name} Home`}
        href="/"
        className="inline-flex shrink-0 items-center lg:hidden"
      >
        <Image
          src="/logo.png"
          alt={siteConfig.name}
          className="h-9 w-9 object-contain transition dark:invert dark:brightness-110"
          width={36}
          height={36}
          sizes="36px"
        />
      </Link>
    );
  }

  return (
    <Link
      aria-label={`${siteConfig.name} Home`}
      href="/"
      className="inline-flex shrink-0 items-center"
    >
      <Image
        src="/logo-full.png"
        alt={siteConfig.name}
        className="h-auto w-36 transition dark:invert dark:brightness-110 xl:w-40"
        width={162}
        height={54}
        sizes="(min-width: 1280px) 160px, 144px"
      />
    </Link>
  );
}
