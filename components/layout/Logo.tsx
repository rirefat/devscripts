import Image from "next/image";
import Link from "next/link";
import { siteConfig } from "@/config/site";

function ProBadge() {
  return (
    <span
      aria-hidden="true"
      className="relative inline-flex h-[18px] shrink-0 select-none items-center rounded-full bg-gradient-to-b from-white to-emerald-50 px-1.5 text-[10px] font-semibold uppercase leading-none tracking-[0.12em] text-emerald-700 shadow-[inset_0_1px_0_rgb(255_255_255/0.9),0_1px_2px_rgb(16_185_129/0.12)] ring-1 ring-inset ring-emerald-600/20 dark:from-emerald-400/[0.16] dark:to-emerald-400/[0.06] dark:text-emerald-300 dark:shadow-[inset_0_1px_0_rgb(255_255_255/0.06),0_0_12px_rgb(52_211_153/0.12)] dark:ring-emerald-400/25"
    >
      Pro
    </span>
  );
}

interface LogoProps {
  compact?: boolean;
}

export default function Logo({ compact = false }: LogoProps) {
  if (compact) {
    return (
      <Link
        aria-label={`${siteConfig.name} Home`}
        href="/"
        className="inline-flex shrink-0 items-center gap-1.5 lg:hidden"
      >
        <Image
          src="/logo.png"
          alt={siteConfig.name}
          className="h-9 w-9 object-contain transition dark:invert dark:opacity-85"
          width={36}
          height={36}
          sizes="36px"
        />
        <ProBadge />
      </Link>
    );
  }

  return (
    <Link
      aria-label={`${siteConfig.name} Home`}
      href="/"
      className="inline-flex shrink-0 items-center gap-1.5"
    >
      <Image
        src="/logo-full.png"
        alt={siteConfig.name}
        className="h-auto w-36 transition dark:invert dark:opacity-85 xl:w-40"
        width={162}
        height={54}
        sizes="(min-width: 1280px) 160px, 144px"
      />
      <ProBadge />
    </Link>
  );
}
