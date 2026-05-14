import { NextRequest, NextResponse } from "next/server";

import { createStyleCase, parseTags, rebuildStyleProfile } from "@/lib/workbench";

export async function POST(request: NextRequest) {
  const body = await request.json();
  const styleCase = await createStyleCase({
    title: body.title ?? "未命名样例",
    type: body.type ?? "article_text",
    platform: body.platform ?? "wechat",
    content: body.content ?? "",
    notes: body.notes ?? "",
    tags: parseTags(body.tags ?? []),
    audience: body.audience ?? "未标注受众",
    openingPattern: body.openingPattern ?? "未标注开头方式",
    closingPattern: body.closingPattern ?? "未标注收束方式",
    highlightSnippet: body.highlightSnippet ?? "",
    visualKeywords: parseTags(body.visualKeywords ?? []),
    createdByMemberId: body.createdByMemberId ?? "member_su",
    sourceName: body.sourceName,
    assetFileName: body.assetFileName
  });
  await rebuildStyleProfile();

  return NextResponse.json(styleCase, { status: 201 });
}
