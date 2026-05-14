import { NextRequest, NextResponse } from "next/server";

import { createFeedback } from "@/lib/workbench";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const body = await request.json();

  await createFeedback(
    body.requestId ?? id,
    body.targetId ?? id,
    body.contentType ?? "wechat_article",
    body.verdict ?? "needs_revision",
    body.comment ?? "",
    body.createdByMemberId ?? "member_su"
  );

  return NextResponse.json({ ok: true }, { status: 201 });
}

