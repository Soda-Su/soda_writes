"use server";

import { redirect } from "next/navigation";

import { requireMember } from "@/lib/auth";
import { importGzhReferences } from "@/lib/gzh-import";
import { saveUpload } from "@/lib/store";
import {
  createFeedback,
  createGeneration,
  createSourcePack,
  createStyleCase,
  importUrlSource,
  parseTags,
  rebuildStyleProfile,
  regenerateGeneration
} from "@/lib/workbench";

function stringValue(value: FormDataEntryValue | null): string {
  return typeof value === "string" ? value.trim() : "";
}

function stringValues(value: string): string[] {
  return value
    .split(/[\n,，\s]+/)
    .map((item) => item.trim())
    .filter(Boolean);
}

function parseUrlInputs(rawValue: string): string[] {
  return Array.from(
    new Set(
      stringValues(rawValue).filter((item) => /^https?:\/\//i.test(item))
    )
  ).slice(0, 3);
}

async function readTextFile(file: File): Promise<string> {
  if (!file.name) {
    return "";
  }

  if (file.type.startsWith("text/") || /\.(md|txt|markdown)$/i.test(file.name)) {
    return file.text();
  }

  return "";
}

function visualKeywordsValue(formData: FormData): string[] {
  return parseTags(stringValue(formData.get("visualKeywords")));
}

function caseMetaFromForm(formData: FormData) {
  return {
    audience: stringValue(formData.get("audience")),
    openingPattern: stringValue(formData.get("openingPattern")),
    closingPattern: stringValue(formData.get("closingPattern")),
    highlightSnippet: stringValue(formData.get("highlightSnippet")),
    visualKeywords: visualKeywordsValue(formData)
  };
}

export async function importArticleCaseAction(formData: FormData) {
  const member = await requireMember();
  const title = stringValue(formData.get("title")) || "未命名文章样例";
  const notes = stringValue(formData.get("notes"));
  const tags = parseTags(stringValue(formData.get("tags")));
  const pastedContent = stringValue(formData.get("content"));
  const file = formData.get("file");
  const meta = caseMetaFromForm(formData);

  let content = pastedContent;
  let sourceName = "";

  if (file instanceof File && file.size > 0) {
    sourceName = file.name;
    content = content || (await readTextFile(file));

    const buffer = new Uint8Array(await file.arrayBuffer());
    await saveUpload(`${Date.now()}-${file.name}`, buffer);
  }

  await createStyleCase({
    title,
    type: content.includes("# ") ? "wechat_markdown" : "article_text",
    platform: "wechat",
    content: content || "该文件已上传，等待后续人工补充正文摘要。",
    notes,
    tags,
    audience: meta.audience || "未标注受众",
    openingPattern: meta.openingPattern || "未标注开头方式",
    closingPattern: meta.closingPattern || "未标注收束方式",
    highlightSnippet:
      meta.highlightSnippet ||
      content
        .split(/[\n。！？!?\r]/)
        .map((line) => line.trim())
        .find((line) => line.length >= 12) ||
      "",
    visualKeywords: meta.visualKeywords,
    createdByMemberId: member.id,
    sourceName
  });
  await rebuildStyleProfile();

  redirect("/style-library");
}

export async function importArticleBatchAction(formData: FormData) {
  const member = await requireMember();
  const files = formData.getAll("files").filter((item): item is File => item instanceof File && item.size > 0);
  const notes = stringValue(formData.get("notes"));
  const tags = parseTags(stringValue(formData.get("tags")));
  const meta = caseMetaFromForm(formData);

  for (const file of files) {
    const content = await readTextFile(file);
    await saveUpload(`${Date.now()}-${file.name}`, new Uint8Array(await file.arrayBuffer()));
    await createStyleCase({
      title: file.name.replace(/\.[^.]+$/, ""),
      type: content.includes("# ") ? "wechat_markdown" : "article_text",
      platform: "wechat",
      content: content || `已上传文件：${file.name}`,
      notes,
      tags,
      audience: meta.audience || "未标注受众",
      openingPattern: meta.openingPattern || "未标注开头方式",
      closingPattern: meta.closingPattern || "未标注收束方式",
      highlightSnippet:
        meta.highlightSnippet ||
        content
          .split(/[\n。！？!?\r]/)
          .map((line) => line.trim())
          .find((line) => line.length >= 12) ||
        "",
      visualKeywords: meta.visualKeywords,
      createdByMemberId: member.id,
      sourceName: file.name
    });
  }

  await rebuildStyleProfile();
  redirect("/style-library");
}

export async function importVisualCaseAction(formData: FormData) {
  const member = await requireMember();
  const title = stringValue(formData.get("title")) || "未命名视觉样例";
  const notes = stringValue(formData.get("notes"));
  const content = stringValue(formData.get("content"));
  const tags = parseTags(stringValue(formData.get("tags")));
  const file = formData.get("file");
  const meta = caseMetaFromForm(formData);

  let assetFileName = "";

  if (file instanceof File && file.size > 0) {
    assetFileName = await saveUpload(
      `${Date.now()}-${file.name}`,
      new Uint8Array(await file.arrayBuffer())
    );
  }

  await createStyleCase({
    title,
    type: "xhs_image",
    platform: "xiaohongshu",
    content: content || "已上传视觉参考图，建议补充封面标题层级、色板和构图说明。",
    notes,
    tags,
    audience: meta.audience || "未标注受众",
    openingPattern: meta.openingPattern || "封面即判断句",
    closingPattern: meta.closingPattern || "最后一屏给行动提示",
    highlightSnippet: meta.highlightSnippet || content || "封面只讲一个判断。",
    visualKeywords: meta.visualKeywords,
    createdByMemberId: member.id,
    sourceName: file instanceof File ? file.name : "",
    assetFileName
  });
  await rebuildStyleProfile();

  redirect("/style-library");
}

export async function importVisualBatchAction(formData: FormData) {
  const member = await requireMember();
  const files = formData.getAll("files").filter((item): item is File => item instanceof File && item.size > 0);
  const notes = stringValue(formData.get("notes"));
  const content = stringValue(formData.get("content"));
  const tags = parseTags(stringValue(formData.get("tags")));
  const meta = caseMetaFromForm(formData);

  for (const file of files) {
    const assetFileName = await saveUpload(
      `${Date.now()}-${file.name}`,
      new Uint8Array(await file.arrayBuffer())
    );
    await createStyleCase({
      title: file.name.replace(/\.[^.]+$/, ""),
      type: "xhs_image",
      platform: "xiaohongshu",
      content: content || `历史封面参考：${file.name}`,
      notes,
      tags,
      audience: meta.audience || "未标注受众",
      openingPattern: meta.openingPattern || "封面即判断句",
      closingPattern: meta.closingPattern || "最后一屏给行动提示",
      highlightSnippet: meta.highlightSnippet || content || "封面只讲一个判断。",
      visualKeywords: meta.visualKeywords,
      createdByMemberId: member.id,
      sourceName: file.name,
      assetFileName
    });
  }

  await rebuildStyleProfile();
  redirect("/style-library");
}

export async function rebuildStyleProfileAction() {
  await requireMember();
  await rebuildStyleProfile();
  redirect("/style-library");
}

export async function importGzhReferencesAction() {
  const member = await requireMember();
  await importGzhReferences(member.id);
  redirect("/style-library");
}

export async function createGenerationAction(formData: FormData) {
  const member = await requireMember();
  const topic = stringValue(formData.get("topic"));
  const wechatArticleKind = stringValue(formData.get("wechatArticleKind")) || "干货型";
  const audience = stringValue(formData.get("audience")) || "关注内容增长的创作者";
  const constraints = [`文章类型:${wechatArticleKind}`, ...parseTags(stringValue(formData.get("constraints")))];
  const outputTarget = stringValue(formData.get("outputTarget")) as
    | "wechat"
    | "xiaohongshu"
    | "both";
  const styleProfileId = stringValue(formData.get("styleProfileId"));
  const notes = stringValue(formData.get("notes"));
  const urls = parseUrlInputs(stringValue(formData.get("urls")));
  const upload = formData.get("file");
  const sourcePackIds = new Set<string>();

  if (notes) {
    const sourcePack = await createSourcePack({
      title: `${topic} 手动资料说明`,
      topic,
      sourceType: "note",
      rawText: notes,
      notes: "由创作台手动输入",
      createdByMemberId: member.id
    });
    sourcePackIds.add(sourcePack.id);
  }

  for (const url of urls) {
    const sourcePack = await importUrlSource(url, topic, member.id);
    sourcePackIds.add(sourcePack.id);
  }

  if (upload instanceof File && upload.size > 0) {
    const rawText = await readTextFile(upload);
    await saveUpload(`${Date.now()}-${upload.name}`, new Uint8Array(await upload.arrayBuffer()));
    const sourcePack = await createSourcePack({
      title: upload.name,
      topic,
      sourceType: "upload",
      rawText: rawText || `已上传文件：${upload.name}`,
      notes: "由创作台上传资料包。",
      createdByMemberId: member.id,
      sourceName: upload.name
    });
    sourcePackIds.add(sourcePack.id);
  }

  const generation = await createGeneration({
    topic,
    audience,
    outputTarget: outputTarget || "both",
    constraints,
    createdByMemberId: member.id,
    styleProfileId,
    sourcePackIds: Array.from(sourcePackIds)
  });

  redirect(`/generations/${generation.id}`);
}

export async function regenerateGenerationAction(formData: FormData) {
  await requireMember();
  const requestId = stringValue(formData.get("requestId"));
  await regenerateGeneration(requestId);
  redirect(`/generations/${requestId}`);
}

export async function submitFeedbackAction(formData: FormData) {
  const member = await requireMember();
  const requestId = stringValue(formData.get("requestId"));
  const contentType = stringValue(formData.get("contentType")) as
    | "wechat_article"
    | "xiaohongshu_post";
  const targetId =
    contentType === "xiaohongshu_post"
      ? stringValue(formData.get("xhsTargetId"))
      : stringValue(formData.get("articleTargetId"));
  const verdict = stringValue(formData.get("verdict")) as
    | "on_brand"
    | "off_brand"
    | "usable"
    | "needs_revision";
  const comment = stringValue(formData.get("comment"));

  await createFeedback(requestId, targetId, contentType, verdict, comment, member.id);
  redirect(`/generations/${requestId}`);
}
