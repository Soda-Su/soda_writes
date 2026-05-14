export type StyleCaseType =
  | "article_text"
  | "wechat_markdown"
  | "xhs_caption"
  | "xhs_image";
export type StylePlatform = "wechat" | "xiaohongshu";

export type SourcePackType = "upload" | "url" | "note";
export type OutputTarget = "wechat" | "xiaohongshu" | "both";
export type RequestStatus = "draft" | "processing" | "completed";
export type FeedbackVerdict =
  | "on_brand"
  | "off_brand"
  | "usable"
  | "needs_revision";

export interface Workspace {
  id: string;
  name: string;
  description: string;
  contentNorthStar: string;
  createdAt: string;
}

export interface Member {
  id: string;
  workspaceId: string;
  name: string;
  email: string;
  title: string;
  accent: string;
}

export interface StyleCase {
  id: string;
  workspaceId: string;
  title: string;
  type: StyleCaseType;
  platform: StylePlatform;
  content: string;
  notes: string;
  tags: string[];
  audience: string;
  openingPattern: string;
  closingPattern: string;
  highlightSnippet: string;
  visualKeywords: string[];
  createdByMemberId: string;
  createdAt: string;
  sourceName?: string;
  assetFileName?: string;
}

export interface StyleProfileStats {
  totalCases: number;
  wechatCases: number;
  xiaohongshuCases: number;
  markdownCases: number;
  visualCases: number;
}

export interface StyleProfile {
  id: string;
  workspaceId: string;
  name: string;
  creatorLabel: string;
  toneSummary: string;
  structureSummary: string;
  layoutSummary: string;
  visualSummary: string;
  reusableRules: string[];
  toneKeywords: string[];
  openingPatterns: string[];
  closingPatterns: string[];
  visualKeywords: string[];
  signatureSnippets: string[];
  stats: StyleProfileStats;
  representativeCaseIds: string[];
  updatedAt: string;
}

export interface SourcePack {
  id: string;
  workspaceId: string;
  title: string;
  topic: string;
  sourceType: SourcePackType;
  url?: string;
  rawText: string;
  notes: string;
  extractedFacts: string[];
  createdByMemberId: string;
  createdAt: string;
  status: "ready" | "needs_review";
  sourceName?: string;
}

export interface GenerationRequest {
  id: string;
  workspaceId: string;
  styleProfileId: string;
  sourcePackIds: string[];
  topic: string;
  audience: string;
  outputTarget: OutputTarget;
  status: RequestStatus;
  constraints: string[];
  createdByMemberId: string;
  createdAt: string;
  completedAt?: string;
}

export interface GeneratedArticle {
  id: string;
  requestId: string;
  title: string;
  summary: string;
  markdown: string;
  titleCandidates: string[];
  heroImageSuggestions: string[];
  version: number;
  provider?: "rule-engine" | "openai";
  model?: string;
  createdAt: string;
}

export interface GeneratedImageAsset {
  id: string;
  requestId: string;
  role: "cover" | "detail" | "quote" | "process" | "ending";
  headline: string;
  caption: string;
  visualPrompt: string;
  palette: string[];
  aspectRatio: "3:4" | "1:1";
  provider?: "rule-engine" | "openai";
  model?: string;
  generatedFileName?: string;
  createdAt: string;
}

export interface GeneratedXhsPost {
  id: string;
  requestId: string;
  title: string;
  caption: string;
  slideIds: string[];
  publishingNotes: string[];
  provider?: "rule-engine" | "openai";
  model?: string;
  createdAt: string;
}

export interface FeedbackRecord {
  id: string;
  requestId: string;
  targetId: string;
  contentType: "wechat_article" | "xiaohongshu_post";
  verdict: FeedbackVerdict;
  comment: string;
  createdByMemberId: string;
  createdAt: string;
}

export interface WorkbenchStore {
  workspace: Workspace;
  members: Member[];
  styleCases: StyleCase[];
  styleProfiles: StyleProfile[];
  sourcePacks: SourcePack[];
  generationRequests: GenerationRequest[];
  generatedArticles: GeneratedArticle[];
  generatedImageAssets: GeneratedImageAsset[];
  generatedXhsPosts: GeneratedXhsPost[];
  feedbackRecords: FeedbackRecord[];
}

export interface CreateStyleCaseInput {
  title: string;
  type: StyleCaseType;
  platform: StylePlatform;
  content: string;
  notes: string;
  tags: string[];
  audience: string;
  openingPattern: string;
  closingPattern: string;
  highlightSnippet: string;
  visualKeywords: string[];
  createdByMemberId: string;
  sourceName?: string;
  assetFileName?: string;
}

export interface CreateSourcePackInput {
  title: string;
  topic: string;
  sourceType: SourcePackType;
  rawText: string;
  notes: string;
  createdByMemberId: string;
  extractedFacts?: string[];
  status?: "ready" | "needs_review";
  url?: string;
  sourceName?: string;
}

export interface CreateGenerationInput {
  topic: string;
  audience: string;
  outputTarget: OutputTarget;
  constraints: string[];
  createdByMemberId: string;
  styleProfileId: string;
  sourcePackIds: string[];
}
