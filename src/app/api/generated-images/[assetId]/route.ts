import { NextResponse } from "next/server";
import path from "node:path";

import { readGeneratedImage, readStore } from "@/lib/store";

function buildSvg(
  headline: string,
  caption: string,
  palette: string[],
  role: string
): string {
  const [bg, text, accent] = palette;
  const safeHeadline = headline.replace(/[<>&]/g, "");
  const safeCaption = caption.replace(/[<>&]/g, "");

  return `
    <svg width="900" height="1200" viewBox="0 0 900 1200" fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect width="900" height="1200" rx="48" fill="${bg}" />
      <rect x="56" y="56" width="788" height="1088" rx="38" stroke="rgba(0,0,0,0.08)" />
      <circle cx="750" cy="180" r="120" fill="${accent}" fill-opacity="0.15" />
      <circle cx="180" cy="980" r="180" fill="${accent}" fill-opacity="0.09" />
      <path d="M110 240C250 160 410 150 610 180" stroke="${accent}" stroke-width="6" stroke-linecap="round" />
      <text x="90" y="120" fill="${accent}" font-size="28" font-family="Arial, PingFang SC, sans-serif" letter-spacing="8">SODA WRITES / ${role.toUpperCase()}</text>
      <text x="90" y="360" fill="${text}" font-size="74" font-weight="700" font-family="Arial, PingFang SC, sans-serif">
        <tspan x="90" dy="0">${safeHeadline.slice(0, 12)}</tspan>
        <tspan x="90" dy="96">${safeHeadline.slice(12, 24)}</tspan>
        <tspan x="90" dy="96">${safeHeadline.slice(24, 36)}</tspan>
      </text>
      <rect x="90" y="760" width="340" height="4" rx="2" fill="${accent}" />
      <text x="90" y="840" fill="${text}" font-size="32" font-family="Arial, PingFang SC, sans-serif">
        <tspan x="90" dy="0">${safeCaption.slice(0, 18)}</tspan>
        <tspan x="90" dy="54">${safeCaption.slice(18, 36)}</tspan>
        <tspan x="90" dy="54">${safeCaption.slice(36, 54)}</tspan>
      </text>
      <text x="90" y="1088" fill="${text}" fill-opacity="0.56" font-size="24" font-family="Arial, PingFang SC, sans-serif">editorial mood / paper texture / handwritten accent</text>
    </svg>
  `;
}

export async function GET(
  _request: Request,
  context: { params: Promise<{ assetId: string }> }
) {
  const { assetId } = await context.params;
  const store = await readStore();
  const asset = store.generatedImageAssets.find((item) => item.id === assetId);

  if (!asset) {
    return new NextResponse("Not found", { status: 404 });
  }

  if (asset.generatedFileName) {
    try {
      const bytes = await readGeneratedImage(asset.generatedFileName);
      const extension = path.extname(asset.generatedFileName).toLowerCase();
      const contentType =
        extension === ".webp"
          ? "image/webp"
          : extension === ".jpeg" || extension === ".jpg"
            ? "image/jpeg"
            : "image/png";

      return new NextResponse(new Uint8Array(bytes), {
        headers: {
          "Content-Type": contentType,
          "Cache-Control": "no-store"
        }
      });
    } catch {
      // Fall back to SVG preview below if the generated asset is unavailable.
    }
  }

  const svg = buildSvg(asset.headline, asset.caption, asset.palette, asset.role);
  return new NextResponse(svg, {
    headers: {
      "Content-Type": "image/svg+xml",
      "Cache-Control": "no-store"
    }
  });
}
