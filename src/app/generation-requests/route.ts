import { NextRequest, NextResponse } from "next/server";

import { createGeneration, parseTags } from "@/lib/workbench";

export async function POST(request: NextRequest) {
  const body = await request.json();
  const result = await createGeneration({
    topic: body.topic ?? "未命名任务",
    audience: body.audience ?? "关注内容增长的创作者",
    outputTarget: body.outputTarget ?? "both",
    constraints: parseTags(body.constraints ?? []),
    createdByMemberId: body.createdByMemberId ?? "member_su",
    styleProfileId: body.styleProfileId ?? "profile_signature",
    sourcePackIds: Array.isArray(body.sourcePackIds) ? body.sourcePackIds : []
  });

  return NextResponse.json(result, { status: 201 });
}
