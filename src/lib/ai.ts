import { GenerationRequest, SourcePack, StyleCase, StyleProfile } from "@/lib/types";

type WechatArticleKind = "介绍型" | "干货型" | "营销型";

export interface OpenAIWechatArticleDraft {
  title: string;
  summary: string;
  titleCandidates: string[];
  markdown: string;
  heroImageSuggestions: string[];
}

const OPENAI_BASE_URL = "https://api.openai.com/v1/responses";

function pickModel(): string {
  return process.env.OPENAI_TEXT_MODEL?.trim() || "gpt-5";
}

export function isOpenAIEnabled(): boolean {
  return Boolean(process.env.OPENAI_API_KEY?.trim());
}

function getRequestedWechatKind(request: GenerationRequest): WechatArticleKind {
  const match = request.constraints.find((item) => item.startsWith("文章类型:"));
  const value = match?.split(":")[1]?.trim();
  if (value === "介绍型" || value === "营销型") {
    return value;
  }
  return "干货型";
}

function getKindBrief(kind: WechatArticleKind): string {
  if (kind === "介绍型") {
    return "重点做项目/方向解析：先解释这是什么，再判断适合谁、值不值得、有哪些隐藏门槛。";
  }
  if (kind === "营销型") {
    return "重点做结果证明与资源展示：先亮结果，再给证据，最后自然转到咨询或服务价值。";
  }
  return "重点做方法拆解：先抛痛点，再给步骤、误区和行动建议。";
}

function compactReferenceCase(styleCase: StyleCase) {
  const content = styleCase.content.replace(/\s+/g, " ").trim();
  return {
    title: styleCase.title,
    tags: styleCase.tags,
    openingPattern: styleCase.openingPattern,
    closingPattern: styleCase.closingPattern,
    highlightSnippet: styleCase.highlightSnippet,
    excerpt: content.slice(0, 1200)
  };
}

function compactSourcePack(sourcePack: SourcePack) {
  return {
    title: sourcePack.title,
    sourceType: sourcePack.sourceType,
    status: sourcePack.status,
    notes: sourcePack.notes,
    facts: sourcePack.extractedFacts.slice(0, 8),
    rawText: sourcePack.rawText.slice(0, 2500)
  };
}

function extractOutputText(payload: unknown): string {
  if (!payload || typeof payload !== "object") {
    return "";
  }

  const maybe = payload as {
    output_text?: string;
    output?: Array<{ content?: Array<{ type?: string; text?: string }> }>;
  };

  if (typeof maybe.output_text === "string" && maybe.output_text.trim()) {
    return maybe.output_text;
  }

  const parts =
    maybe.output
      ?.flatMap((item) => item.content ?? [])
      .filter((item) => item.type === "output_text" || item.type === "text")
      .map((item) => item.text ?? "")
      .join("") ?? "";

  return parts.trim();
}

function normalizeDraft(raw: OpenAIWechatArticleDraft): OpenAIWechatArticleDraft {
  return {
    title: raw.title.trim(),
    summary: raw.summary.trim(),
    titleCandidates: raw.titleCandidates.map((item) => item.trim()).filter(Boolean).slice(0, 3),
    markdown: raw.markdown.trim(),
    heroImageSuggestions: raw.heroImageSuggestions.map((item) => item.trim()).filter(Boolean).slice(0, 3)
  };
}

export async function generateWechatArticleWithOpenAI(args: {
  request: GenerationRequest;
  profile: StyleProfile;
  sourcePacks: SourcePack[];
  referenceCases: StyleCase[];
}): Promise<{ draft: OpenAIWechatArticleDraft; model: string }> {
  const apiKey = process.env.OPENAI_API_KEY?.trim();
  if (!apiKey) {
    throw new Error("OPENAI_API_KEY is missing");
  }

  const model = pickModel();
  const requestedKind = getRequestedWechatKind(args.request);

  const systemPrompt = [
    "你是一位中文内容策略编辑，擅长把资料包写成真正可发布的微信公众号文章。",
    "你的任务不是解释系统规则，而是直接写成稿。",
    "必须严格遵守这些要求：",
    "1. 只使用给定资料中的事实，不要编造项目细节、时间、政策、录取数据或案例。",
    "2. 如果资料不够，允许保守表达，但不要用“作为AI”或系统说明。",
    "3. 输出必须是自然中文，不要混入网页导航、页脚、菜单、HTML 痕迹或英文噪声。",
    "4. 正文要像成熟的公众号文章：有标题、导语、小标题、节奏和收束。",
    "5. 不要在正文中解释“为什么像某种风格”或“沿用了哪些规则”。",
    `6. 本次文章类型是：${requestedKind}。${getKindBrief(requestedKind)}`,
    "7. 参考案例只用于学习语气、结构和判断方式，不能照抄具体句子或事实。"
  ].join("\n");

  const userPayload = {
    topic: args.request.topic,
    audience: args.request.audience,
    articleKind: requestedKind,
    constraints: args.request.constraints,
    styleProfile: {
      toneSummary: args.profile.toneSummary,
      structureSummary: args.profile.structureSummary,
      layoutSummary: args.profile.layoutSummary,
      reusableRules: args.profile.reusableRules,
      toneKeywords: args.profile.toneKeywords,
      openingPatterns: args.profile.openingPatterns,
      closingPatterns: args.profile.closingPatterns,
      signatureSnippets: args.profile.signatureSnippets.slice(0, 4)
    },
    referenceCases: args.referenceCases.map(compactReferenceCase),
    sourcePacks: args.sourcePacks.map(compactSourcePack)
  };

  const schema = {
    type: "object",
    additionalProperties: false,
    required: ["title", "summary", "titleCandidates", "markdown", "heroImageSuggestions"],
    properties: {
      title: { type: "string" },
      summary: { type: "string" },
      titleCandidates: {
        type: "array",
        items: { type: "string" },
        minItems: 3,
        maxItems: 3
      },
      markdown: { type: "string" },
      heroImageSuggestions: {
        type: "array",
        items: { type: "string" },
        minItems: 2,
        maxItems: 3
      }
    }
  };

  const response = await fetch(OPENAI_BASE_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`
    },
    body: JSON.stringify({
      model,
      reasoning: { effort: "medium" },
      input: [
        {
          role: "system",
          content: [{ type: "input_text", text: systemPrompt }]
        },
        {
          role: "user",
          content: [
            {
              type: "input_text",
              text: `请基于下面的 JSON 输入直接输出结果。\n${JSON.stringify(userPayload, null, 2)}`
            }
          ]
        }
      ],
      text: {
        format: {
          type: "json_schema",
          name: "wechat_article_draft",
          strict: true,
          schema
        }
      }
    })
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`OpenAI request failed: ${response.status} ${errorText}`);
  }

  const payload = (await response.json()) as unknown;
  const outputText = extractOutputText(payload);
  if (!outputText) {
    throw new Error("OpenAI response did not include output_text");
  }

  const parsed = JSON.parse(outputText) as OpenAIWechatArticleDraft;
  return {
    draft: normalizeDraft(parsed),
    model
  };
}
