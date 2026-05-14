import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

import { seedStore } from "@/lib/seed";
import { StyleCase, StyleProfile, WorkbenchStore } from "@/lib/types";

const storageDir = path.join(process.cwd(), "storage");
const uploadsDir = path.join(storageDir, "uploads");
const generatedDir = path.join(storageDir, "generated");
const styleEnginePath = path.join(storageDir, "style-engine.json");
const storePath = path.join(storageDir, "runtime-store.json");

async function ensureStorage() {
  await mkdir(storageDir, { recursive: true });
  await mkdir(uploadsDir, { recursive: true });
  await mkdir(generatedDir, { recursive: true });
}

function cloneSeed(): WorkbenchStore {
  return JSON.parse(JSON.stringify(seedStore)) as WorkbenchStore;
}

function normalizeStyleCase(styleCase: StyleCase): StyleCase {
  const platform =
    styleCase.platform ??
    (styleCase.type === "xhs_caption" || styleCase.type === "xhs_image"
      ? "xiaohongshu"
      : "wechat");

  return {
    ...styleCase,
    platform,
    audience: styleCase.audience ?? "未标注受众",
    openingPattern: styleCase.openingPattern ?? "未标注开头方式",
    closingPattern: styleCase.closingPattern ?? "未标注收束方式",
    highlightSnippet:
      styleCase.highlightSnippet ??
      styleCase.content
        .split(/[\n。！？!?\r]/)
        .map((line) => line.trim())
        .find((line) => line.length >= 12) ??
      "",
    visualKeywords: styleCase.visualKeywords ?? []
  };
}

function normalizeStyleProfile(styleProfile: StyleProfile, styleCases: StyleCase[]): StyleProfile {
  const wechatCases = styleCases.filter((item) => item.platform === "wechat").length;
  const xiaohongshuCases = styleCases.filter((item) => item.platform === "xiaohongshu").length;
  const markdownCases = styleCases.filter((item) => item.type === "wechat_markdown").length;
  const visualCases = styleCases.filter((item) => item.type === "xhs_image").length;

  return {
    ...styleProfile,
    toneKeywords: styleProfile.toneKeywords ?? [],
    openingPatterns: styleProfile.openingPatterns ?? [],
    closingPatterns: styleProfile.closingPatterns ?? [],
    visualKeywords: styleProfile.visualKeywords ?? [],
    signatureSnippets: styleProfile.signatureSnippets ?? [],
    stats: styleProfile.stats ?? {
      totalCases: styleCases.length,
      wechatCases,
      xiaohongshuCases,
      markdownCases,
      visualCases
    }
  };
}

function normalizeStore(store: WorkbenchStore): WorkbenchStore {
  const styleCases = store.styleCases.map(normalizeStyleCase);
  const styleProfiles = store.styleProfiles.map((item) =>
    normalizeStyleProfile(item, styleCases)
  );

  return {
    ...store,
    styleCases,
    styleProfiles
  };
}

export async function readStore(): Promise<WorkbenchStore> {
  await ensureStorage();

  try {
    const content = await readFile(storePath, "utf8");
    return normalizeStore(JSON.parse(content) as WorkbenchStore);
  } catch {
    const initial = cloneSeed();
    await writeFile(storePath, JSON.stringify(initial, null, 2), "utf8");
    return normalizeStore(initial);
  }
}

export async function writeStore(store: WorkbenchStore): Promise<void> {
  await ensureStorage();
  await writeFile(storePath, JSON.stringify(store, null, 2), "utf8");
}

export async function mutateStore(
  updater: (store: WorkbenchStore) => WorkbenchStore | Promise<WorkbenchStore>
): Promise<WorkbenchStore> {
  const current = await readStore();
  const next = await updater(current);
  await writeStore(next);
  return next;
}

export async function saveUpload(fileName: string, bytes: Uint8Array): Promise<string> {
  await ensureStorage();
  const sanitized = fileName.replace(/[^a-zA-Z0-9._-]/g, "-");
  const absolutePath = path.join(uploadsDir, sanitized);
  await writeFile(absolutePath, bytes);
  return sanitized;
}

export async function saveGeneratedImage(
  fileName: string,
  bytes: Uint8Array
): Promise<string> {
  await ensureStorage();
  const sanitized = fileName.replace(/[^a-zA-Z0-9._-]/g, "-");
  const absolutePath = path.join(generatedDir, sanitized);
  await writeFile(absolutePath, bytes);
  return sanitized;
}

export async function readGeneratedImage(fileName: string): Promise<Buffer> {
  await ensureStorage();
  return readFile(path.join(generatedDir, fileName));
}

export async function writeStyleEngineArtifact(payload: unknown): Promise<void> {
  await ensureStorage();
  await writeFile(styleEnginePath, JSON.stringify(payload, null, 2), "utf8");
}

export async function readStyleEngineArtifact<T>(): Promise<T | null> {
  await ensureStorage();
  try {
    const content = await readFile(styleEnginePath, "utf8");
    return JSON.parse(content) as T;
  } catch {
    return null;
  }
}
