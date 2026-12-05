import { NextResponse } from "next/server";
import { getSearchIndex } from "@/lib/content/repository";

export const dynamic = "force-static";

export function GET() {
  const index = getSearchIndex();
  return NextResponse.json(index, {
    headers: {
      "Cache-Control": "public, max-age=3600, stale-while-revalidate=86400",
    },
  });
}
