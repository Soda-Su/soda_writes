import { execFile } from "node:child_process";
import { readdir } from "node:fs/promises";
import path from "node:path";
import { promisify } from "node:util";

import { createStyleCase, rebuildStyleProfile } from "@/lib/workbench";

const execFileAsync = promisify(execFile);

const GZH_ROOT = path.join(process.cwd(), "_references", "_gzh");
const SWIFT_SCRIPT = path.join(process.cwd(), "scripts", "extract_pdf_text.swift");

type GzhArticleKind = "介绍型" | "干货型" | "营销型";

function inferKind(fileName: string): GzhArticleKind {
  if (fileName.startsWith("介绍型")) {
    return "介绍型";
  }
  if (fileName.startsWith("营销型")) {
    return "营销型";
  }
  return "干货型";
}

function inferOpeningPattern(kind: GzhArticleKind): string {
  if (kind === "介绍型") {
    return "从项目/领域疑问切入，再给背景铺垫";
  }
  if (kind === "营销型") {
    return "先亮结果或资源，再进入证明";
  }
  return "从申请痛点切入，再给方法拆解";
}

function inferClosingPattern(kind: GzhArticleKind): string {
  if (kind === "介绍型") {
    return "回到适合人群与行动建议";
  }
  if (kind === "营销型") {
    return "回到服务价值并推动咨询转化";
  }
  return "回到执行建议或课程/资源入口";
}

function inferAudience(kind: GzhArticleKind): string {
  if (kind === "介绍型") {
    return "对具体项目或研究方向感兴趣的申请者";
  }
  if (kind === "营销型") {
    return "有申请、科研或求职咨询需求的潜在学员";
  }
  return "正在准备申请或提升科研能力的同学";
}

function stripPrefix(fileName: string): string {
  return fileName.replace(/\.pdf$/i, "").replace(/^(介绍型|干货型|营销型)\s*-\s*/, "");
}

function parseExtractedText(output: string): string {
  return output
    .split(/---PAGE:\d+---/g)
    .map((item) => item.trim())
    .filter((item) => item && item !== "<EMPTY>")
    .join("\n\n");
}

function pickHighlight(text: string): string {
  const lines = text
    .split(/[\n。！？!?\r]/)
    .map((line) => line.trim())
    .filter((line) => line.length >= 16);
  return lines[0] ?? "";
}

export async function importGzhReferences(createdByMemberId: string) {
  const files = (await readdir(GZH_ROOT)).filter((name) => name.endsWith(".pdf")).sort();
  const imported = [];

  for (const fileName of files) {
    const fullPath = path.join(GZH_ROOT, fileName);
    const { stdout } = await execFileAsync(
      "/usr/bin/swift",
      [SWIFT_SCRIPT, fullPath],
      {
        cwd: process.cwd(),
        env: {
          ...process.env,
          HOME: "/tmp",
          SWIFT_MODULE_CACHE_PATH: "/tmp/swift-module-cache"
        },
        maxBuffer: 10 * 1024 * 1024
      }
    );

    const text = parseExtractedText(stdout);
    const kind = inferKind(fileName);
    const title = stripPrefix(fileName);

    imported.push(
      await createStyleCase({
        title,
        type: "wechat_markdown",
        platform: "wechat",
        content: text,
        notes: `由公众号参考库导入，文章类型：${kind}`,
        tags: ["公众号", kind],
        audience: inferAudience(kind),
        openingPattern: inferOpeningPattern(kind),
        closingPattern: inferClosingPattern(kind),
        highlightSnippet: pickHighlight(text),
        visualKeywords: ["小标题", "短段落", "重点句"],
        createdByMemberId,
        sourceName: fileName
      })
    );
  }

  await rebuildStyleProfile();
  return { count: imported.length, items: imported };
}

