import { NextRequest, NextResponse } from "next/server";

import { createStyleCase, rebuildStyleProfile, parseTags } from "@/lib/workbench";

export async function POST(request: NextRequest) {
  const body = await request.json();
  const items = Array.isArray(body.items) ? body.items : [];
  const created = [];

  for (const item of items) {
    created.push(
      await createStyleCase({
        title: item.title ?? "未命名样例",
        type: item.type ?? "article_text",
        platform: item.platform ?? "wechat",
        content: item.content ?? "",
        notes: item.notes ?? "",
        tags: parseTags(item.tags ?? []),
        audience: item.audience ?? "未标注受众",
        openingPattern: item.openingPattern ?? "未标注开头方式",
        closingPattern: item.closingPattern ?? "未标注收束方式",
        highlightSnippet: item.highlightSnippet ?? "",
        visualKeywords: parseTags(item.visualKeywords ?? []),
        createdByMemberId: item.createdByMemberId ?? body.createdByMemberId ?? "member_su",
        sourceName: item.sourceName,
        assetFileName: item.assetFileName
      })
    );
  }

  await rebuildStyleProfile();
  return NextResponse.json({ count: created.length, items: created }, { status: 201 });
}
