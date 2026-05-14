import { NextRequest, NextResponse } from "next/server";

import { importUrlSource } from "@/lib/workbench";

export async function POST(request: NextRequest) {
  const body = await request.json();
  const topic = body.topic ?? "未命名话题";
  const createdByMemberId = body.createdByMemberId ?? "member_su";
  const urls = Array.isArray(body.urls)
    ? body.urls.filter((item: unknown): item is string => typeof item === "string").slice(0, 3)
    : typeof body.url === "string"
      ? [body.url]
      : [];

  const sourcePacks = [];
  for (const url of urls) {
    sourcePacks.push(await importUrlSource(url, topic, createdByMemberId));
  }

  return NextResponse.json(sourcePacks, { status: 201 });
}
