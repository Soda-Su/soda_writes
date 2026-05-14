import { NextRequest, NextResponse } from "next/server";

import { rebuildStyleProfile } from "@/lib/workbench";

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => ({}));
  const profile = await rebuildStyleProfile(body.profileId);
  return NextResponse.json(profile);
}

