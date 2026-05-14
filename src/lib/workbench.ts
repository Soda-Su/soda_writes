import { revalidatePath } from "next/cache";

import { generateWechatArticleWithOpenAI, isOpenAIEnabled } from "@/lib/ai";
import { readStore, mutateStore, writeStyleEngineArtifact } from "@/lib/store";
import {
  CreateGenerationInput,
  CreateSourcePackInput,
  CreateStyleCaseInput,
  FeedbackRecord,
  GeneratedArticle,
  GeneratedImageAsset,
  GeneratedXhsPost,
  GenerationRequest,
  SourcePack,
  StyleCase,
  StyleProfile,
  WorkbenchStore
} from "@/lib/types";

type SlideRole = GeneratedImageAsset["role"];
type WechatArticleKind = "介绍型" | "干货型" | "营销型";

interface RuleEngineSnapshot {
  id: string;
  workspaceId: string;
  updatedAt: string;
  toneKeywords: string[];
  reusableRules: string[];
  openingPatterns: string[];
  closingPatterns: string[];
  visualKeywords: string[];
  signatureSnippets: string[];
  titleFrames: string[];
  paragraphMoves: string[];
  xhsHeadlineFrames: string[];
  xhsCaptionFrames: string[];
  actionFrames: string[];
  referenceCaseIds: string[];
}

function makeId(prefix: string): string {
  return `${prefix}_${crypto.randomUUID().slice(0, 8)}`;
}

function timestamp(): string {
  return new Date().toISOString();
}

function getGenerationModeLabel(): string {
  return isOpenAIEnabled() ? "openai-wechat + rule-engine fallback" : "rule-engine";
}

function normalizeTags(raw: string[] | string): string[] {
  const text = Array.isArray(raw) ? raw.join(",") : raw;
  return text
    .split(/[,\n，]/)
    .map((item) => item.trim())
    .filter(Boolean);
}

function decodeHtmlEntities(text: string): string {
  return text
    .replace(/&nbsp;|&#160;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, "\"")
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&#(\d+);/g, (_, code) => String.fromCharCode(Number(code)))
    .replace(/&#x([0-9a-f]+);/gi, (_, code) => String.fromCharCode(Number.parseInt(code, 16)));
}

function countMatches(text: string, pattern: RegExp): number {
  return [...text.matchAll(pattern)].length;
}

function isNoisyLine(line: string): boolean {
  const compact = line.replace(/\s+/g, " ").trim();
  if (!compact) {
    return true;
  }

  const lower = compact.toLowerCase();
  const noiseSignals = [
    "skip to main content",
    "search this site",
    "faculty/staff",
    "open positions",
    "toggle navigation",
    "privacy",
    "terms of use",
    "copyright",
    "all rights reserved",
    "feedback",
    "instagram",
    "linkedin",
    "room reservations"
  ];

  const hitCount = noiseSignals.filter((item) => lower.includes(item)).length;
  if (hitCount >= 2) {
    return true;
  }

  if (/^https?:\/\//i.test(compact) || compact.startsWith("由 URL 自动抓取")) {
    return true;
  }

  if (compact.length > 260 && hitCount >= 1) {
    return true;
  }

  const plusCount = countMatches(compact, /\+/g);
  const pipeCount = countMatches(compact, /[|/]/g);
  if (compact.length > 120 && plusCount + pipeCount >= 8) {
    return true;
  }

  return false;
}

function cleanImportedText(text: string): string {
  const decoded = decodeHtmlEntities(text)
    .replace(/\r/g, "\n")
    .replace(/\t/g, " ")
    .replace(/[ ]{2,}/g, " ");

  const normalizedLines = decoded
    .split(/\n+/)
    .map((line) => line.replace(/\s+/g, " ").trim())
    .filter((line) => line.length >= 8)
    .filter((line) => !isNoisyLine(line));

  return normalizedLines.join("\n\n").trim();
}

function extractReadableHtml(html: string) {
  const titleMatch = html.match(/<title>(.*?)<\/title>/i);
  const h1Match = html.match(/<h1[^>]*>(.*?)<\/h1>/i);
  const withBreaks = html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<noscript[\s\S]*?<\/noscript>/gi, " ")
    .replace(/<\/?(main|article|section|div|p|h1|h2|h3|h4|h5|h6|li|ul|ol|br|header|footer|nav)[^>]*>/gi, "\n")
    .replace(/<[^>]+>/g, " ");
  const cleaned = cleanImportedText(withBreaks);

  return {
    title: decodeHtmlEntities(h1Match?.[1]?.trim() || titleMatch?.[1]?.trim() || "").replace(/\s+/g, " "),
    text: cleaned
  };
}

function sentenceFragments(text: string): string[] {
  return text
    .split(/[\n。！？!?]/)
    .map((line) => line.replace(/\s+/g, " ").trim())
    .filter((line) => line.length >= 12)
    .filter((line) => !isNoisyLine(line));
}

function collectTopFacts(text: string): string[] {
  return uniqueTop(sentenceFragments(cleanImportedText(text)), 6);
}

function uniqueTop(items: string[], limit = 6): string[] {
  return Array.from(new Set(items.map((item) => item.trim()).filter(Boolean))).slice(0, limit);
}

function chineseWindows(text: string): string[] {
  const cleaned = text.replace(/[^\u4e00-\u9fff]/g, "");
  if (cleaned.length < 2) {
    return [];
  }

  const tokens: string[] = [];
  for (let size = 2; size <= 4; size += 1) {
    for (let index = 0; index <= cleaned.length - size; index += 1) {
      tokens.push(cleaned.slice(index, index + size));
      if (tokens.length >= 18) {
        return tokens;
      }
    }
  }
  return tokens;
}

function tokenizeSignal(text: string): string[] {
  const rawTokens = text
    .split(/[\s,，。！？!?:：;；、\n\r/]+/)
    .map((item) => item.trim())
    .filter((item) => item.length >= 2);

  return uniqueTop([...rawTokens, ...chineseWindows(text)], 20);
}

function countSignalOverlap(topic: string, text: string): number {
  const topicTokens = tokenizeSignal(topic).filter((item) => item.length >= 2);
  const haystack = text.toLowerCase();
  return topicTokens.filter((token) => haystack.includes(token.toLowerCase())).length;
}

function assessImportedSource(
  topic: string,
  title: string,
  rawText: string,
  facts: string[]
): { status: "ready" | "needs_review"; note: string } {
  const overlap = countSignalOverlap(topic, `${title}\n${rawText}\n${facts.join("\n")}`);
  const lowerTitle = title.trim().toLowerCase();
  const genericTitle = lowerTitle === "homepage" || lowerTitle === "home";

  if (!rawText.trim() || facts.length === 0) {
    return {
      status: "needs_review",
      note: "自动抓取后没有拿到足够正文，请手动补充摘要。"
    };
  }

  if (genericTitle || overlap === 0) {
    return {
      status: "needs_review",
      note: "自动抓取到的内容更像导航页或泛介绍页，和当前话题不够匹配，建议手动补充关键信息。"
    };
  }

  return {
    status: "ready",
    note: "网页正文已自动抓取并清洗，可直接参与生成。"
  };
}

function detectToneKeywords(styleCases: StyleCase[]): string[] {
  const corpus = styleCases.map((item) => `${item.content}\n${item.notes}\n${item.tags.join(" ")}`).join("\n");
  const pairs: Array<[string, boolean]> = [
    ["真诚", /真诚|坦诚|实话/i.test(corpus)],
    ["判断感", /判断|值得|不值得|坐标/i.test(corpus)],
    ["共情", /焦虑|很多人|如果你也/i.test(corpus)],
    ["克制", /克制|不过度|不煽情/i.test(corpus)],
    ["口语化", /我后来发现|我更想|很多人问我/i.test(corpus)],
    ["行动导向", /行动|今天就去|下一步/i.test(corpus)]
  ];

  return pairs.filter(([, matched]) => matched).map(([label]) => label);
}

function collectSnippets(styleCases: StyleCase[]): string[] {
  return uniqueTop(
    styleCases.flatMap((item) => [item.highlightSnippet, ...collectTopFacts(item.content).slice(0, 1)]),
    6
  );
}

function summarizeTone(styleCases: StyleCase[]): string {
  const corpus = styleCases.map((item) => `${item.title} ${item.content} ${item.notes}`).join("\n");
  const signals = [
    corpus.includes("误解") || corpus.includes("不是") ? "擅长先拆误区，再给判断" : "偏直接给判断",
    corpus.includes("我后来发现") || corpus.includes("我更想") ? "带有第一人称共情视角" : "偏客观总结",
    corpus.includes("行动") || corpus.includes("今天就去") ? "结尾会主动推动读者行动" : "结尾更偏观点收束"
  ];
  return `整体语气真诚克制、判断感明确，${signals.join("，")}。`;
}

function summarizeStructure(styleCases: StyleCase[]): string {
  const markdownCases = styleCases.filter((item) => item.type === "wechat_markdown");
  const headingHeavy = markdownCases.some((item) => item.content.includes("## "));
  const hasQuote = markdownCases.some((item) => item.content.includes("> "));
  return [
    headingHeavy ? "长文结构偏“标题判断句 + 二级标题拆解”" : "长文结构偏连贯叙述",
    hasQuote ? "会插入可截图传播的重点句" : "更少使用重点句引用",
    "常见顺序是先说误区，再拆原因，最后给行动建议"
  ].join("，");
}

function summarizeLayout(styleCases: StyleCase[]): string {
  const shortParagraphs = styleCases.some((item) =>
    item.content.split("\n").some((line) => line.trim().length > 0 && line.trim().length < 28)
  );

  return shortParagraphs
    ? "版式偏短段落、快节奏阅读，公众号适合保留留白和重点句，小红书适合单屏单观点。"
    : "版式偏完整段落，但仍适合通过小标题和列表增强扫描体验。";
}

function summarizeVisual(styleCases: StyleCase[]): string {
  const imageNotes = styleCases
    .filter((item) => item.type === "xhs_image")
    .map((item) => `${item.content} ${item.notes}`)
    .join(" ");

  if (!imageNotes) {
    return "视觉样例不足，建议继续补充历史封面图来稳定色板和信息层级。";
  }

  return imageNotes.includes("米白")
    ? "视觉基调偏米白纸张底、番茄红强调、墨黑正文，强调 editorial 留白和大标题。"
    : `视觉上偏向：${imageNotes.slice(0, 96)}。`;
}

function summarizeAudience(styleCases: StyleCase[]): string[] {
  return uniqueTop(
    styleCases
      .map((item) => item.audience)
      .filter((item) => item && item !== "未标注受众"),
    4
  );
}

function collectOpeningPatterns(styleCases: StyleCase[]): string[] {
  const explicit = uniqueTop(
    styleCases
      .map((item) => item.openingPattern)
      .filter((item) => item && item !== "未标注开头方式"),
    4
  );
  if (explicit.length > 0) {
    return explicit;
  }

  return uniqueTop(
    styleCases.map((item) =>
      item.content.includes("很多人")
        ? "先抛读者误区或常见焦虑"
        : item.content.includes("为什么")
          ? "用提问句切入"
          : "直接给出判断"
    ),
    4
  );
}

function collectClosingPatterns(styleCases: StyleCase[]): string[] {
  const explicit = uniqueTop(
    styleCases
      .map((item) => item.closingPattern)
      .filter((item) => item && item !== "未标注收束方式"),
    4
  );
  if (explicit.length > 0) {
    return explicit;
  }

  return uniqueTop(
    styleCases.map((item) =>
      item.content.includes("今天就去") || item.content.includes("下一步")
        ? "落到行动建议"
        : "用总结句收束"
    ),
    4
  );
}

function collectVisualKeywords(styleCases: StyleCase[]): string[] {
  return uniqueTop(styleCases.flatMap((item) => [...item.visualKeywords, ...item.tags]), 10);
}

function buildProfileStats(styleCases: StyleCase[]) {
  return {
    totalCases: styleCases.length,
    wechatCases: styleCases.filter((item) => item.platform === "wechat").length,
    xiaohongshuCases: styleCases.filter((item) => item.platform === "xiaohongshu").length,
    markdownCases: styleCases.filter((item) => item.type === "wechat_markdown").length,
    visualCases: styleCases.filter((item) => item.type === "xhs_image").length
  };
}

function buildTitleFrames(styleCases: StyleCase[]): string[] {
  const titleSignals = styleCases
    .map((item) => item.title)
    .filter(Boolean)
    .map((title) => {
      if (title.includes("不是")) {
        return "关于{{topic}}，真正拉开差距的，不是更用力，而是更会判断";
      }
      if (title.includes("为什么")) {
        return "为什么做{{topic}}的人，最后拼的不是动作量";
      }
      return "如果你也在做{{topic}}，这几个判断会更重要";
    });

  return uniqueTop(
    [
      ...titleSignals,
      "关于{{topic}}，我更想提醒的是先把判断坐标立住",
      "做{{topic}}时，先别急着更努力",
      "写给{{audience}}：关于{{topic}}，真正该先想清楚的 3 件事"
    ],
    5
  );
}

function getRequestedWechatKind(request: GenerationRequest): WechatArticleKind {
  const match = request.constraints.find((item) => item.startsWith("文章类型:"));
  const value = match?.split(":")[1]?.trim();
  if (value === "介绍型" || value === "营销型") {
    return value;
  }
  return "干货型";
}

function inferWechatKindFromCase(styleCase: StyleCase): WechatArticleKind {
  const haystack = [
    styleCase.tags.join(" "),
    styleCase.notes,
    styleCase.title,
    styleCase.sourceName ?? ""
  ].join("\n");

  if (haystack.includes("介绍型")) {
    return "介绍型";
  }
  if (haystack.includes("营销型")) {
    return "营销型";
  }
  return "干货型";
}

function getKindSpecificTitleFrames(kind: WechatArticleKind): string[] {
  if (kind === "介绍型") {
    return [
      "{{topic}}，现在还值得去吗？",
      "{{topic}}最青睐的是什么背景？",
      "如果你在关注{{topic}}，这几个判断可能比你想得更重要"
    ];
  }
  if (kind === "营销型") {
    return [
      "关于{{topic}}，为什么越来越多人开始找专业团队一起做",
      "{{topic}}这件事，真正拉开差距的是谁在带你走",
      "如果你想把{{topic}}做得更稳，这些资源你应该早点知道"
    ];
  }
  return [
    "{{topic}}究竟怎么做？",
    "全公开：{{topic}}的关键步骤与时间线",
    "如果你正在准备{{topic}}，这篇想先帮你少走弯路"
  ];
}

function getKindSpecificStructure(kind: WechatArticleKind) {
  if (kind === "介绍型") {
    return {
      secondHeading: "这个方向/项目到底在做什么",
      thirdHeading: "它最适合什么样的人",
      fourthHeading: "在决定之前，你还需要想清楚什么",
      closingLabel: "最后给你的建议"
    };
  }
  if (kind === "营销型") {
    return {
      secondHeading: "先看清这件事为什么越来越卷",
      thirdHeading: "我们手里到底有什么可以帮到你",
      fourthHeading: "为什么这些资源能缩短你的试错时间",
      closingLabel: "如果你准备认真推进"
    };
  }
  return {
    secondHeading: "先把这件事拆成几个关键步骤",
    thirdHeading: "最容易踩的坑是什么",
    fourthHeading: "如果你现在就要开始，优先做哪几步",
    closingLabel: "写在最后"
  };
}

function buildParagraphMoves(styleCases: StyleCase[]): string[] {
  return uniqueTop(
    [
      ...styleCases.map((item) => item.openingPattern),
      ...styleCases.map((item) => item.closingPattern),
      "先共情读者的焦虑，再切入判断",
      "先摆误区，再拆资料里的关键信号",
      "最后收回到今天就能执行的一步"
    ],
    8
  );
}

function buildXhsHeadlineFrames(styleCases: StyleCase[]): string[] {
  const frames = styleCases
    .filter((item) => item.platform === "xiaohongshu")
    .map((item) => item.highlightSnippet || item.title)
    .filter(Boolean)
    .map((item) => `{{topic}}：${item.slice(0, 18)}`);

  return uniqueTop(
    [
      ...frames,
      "{{topic}}：先别急着做更多",
      "{{topic}}：真正该补的不是动作量",
      "{{topic}}：这 5 张图只想帮你把判断坐标立住"
    ],
    5
  );
}

function buildXhsCaptionFrames(styleCases: StyleCase[]): string[] {
  const frames = styleCases
    .filter((item) => item.platform === "xiaohongshu")
    .map((item) => item.content.slice(0, 80))
    .filter(Boolean);

  return uniqueTop(
    [
      ...frames,
      "很多人做{{topic}}时，最先加的是动作量，最少做的是判断。",
      "如果你最近也在被{{topic}}困住，这组图送给你。"
    ],
    5
  );
}

function buildActionFrames(styleCases: StyleCase[]): string[] {
  return uniqueTop(
    [
      ...styleCases
        .map((item) => item.content)
        .flatMap((content) =>
          collectTopFacts(content).filter(
            (line) => line.includes("今天") || line.includes("下一步") || line.includes("先")
          )
        ),
      "今天就先停掉一个低价值动作。",
      "先把真正要判断的标准写出来。",
      "下一步，不是加量，而是先校准方向。"
    ],
    6
  );
}

function buildRuleEngineSnapshot(styleCases: StyleCase[], profile?: StyleProfile): RuleEngineSnapshot {
  return {
    id: `engine_${styleCases[0]?.workspaceId ?? "workspace_soda"}`,
    workspaceId: styleCases[0]?.workspaceId ?? "workspace_soda",
    updatedAt: timestamp(),
    toneKeywords: profile?.toneKeywords ?? detectToneKeywords(styleCases),
    reusableRules: profile?.reusableRules ?? [
      "开头优先从读者常见误区切入，避免平铺直叙。",
      "正文至少保留一个可截图传播的判断句。",
      "结尾必须给出下一步动作或判断框架。",
      "小红书每张图只负责一个信息点，封面不堆满。"
    ],
    openingPatterns: profile?.openingPatterns ?? collectOpeningPatterns(styleCases),
    closingPatterns: profile?.closingPatterns ?? collectClosingPatterns(styleCases),
    visualKeywords: profile?.visualKeywords ?? collectVisualKeywords(styleCases),
    signatureSnippets: profile?.signatureSnippets ?? collectSnippets(styleCases),
    titleFrames: buildTitleFrames(styleCases),
    paragraphMoves: buildParagraphMoves(styleCases),
    xhsHeadlineFrames: buildXhsHeadlineFrames(styleCases),
    xhsCaptionFrames: buildXhsCaptionFrames(styleCases),
    actionFrames: buildActionFrames(styleCases),
    referenceCaseIds: styleCases.slice(0, 10).map((item) => item.id)
  };
}

function fillFrame(frame: string, request: GenerationRequest, fallbackAudience: string): string {
  return frame
    .replaceAll("{{topic}}", request.topic)
    .replaceAll("{{audience}}", fallbackAudience || request.audience);
}

function gatherRequestSignals(request: GenerationRequest, sourcePacks: SourcePack[]): string[] {
  return uniqueTop(
    [
      request.topic,
      request.audience,
      ...request.constraints,
      ...sourcePacks.map((pack) => pack.topic),
      ...sourcePacks.flatMap((pack) => pack.extractedFacts.slice(0, 4))
    ]
      .flatMap((item) => tokenizeSignal(item))
      .filter(Boolean),
    24
  );
}

function scoreCaseMatch(styleCase: StyleCase, signals: string[], platform?: StyleCase["platform"]): number {
  const haystack = [
    styleCase.title,
    styleCase.content,
    styleCase.notes,
    styleCase.tags.join(" "),
    styleCase.audience,
    styleCase.highlightSnippet
  ].join("\n");

  let score = 0;
  for (const signal of signals) {
    if (signal.length >= 2 && haystack.includes(signal)) {
      score += signal.length >= 4 ? 3 : 1;
    }
  }

  if (platform && styleCase.platform === platform) {
    score += 4;
  }
  if (styleCase.type === "wechat_markdown") {
    score += 2;
  }
  if (styleCase.type === "xhs_image") {
    score += 2;
  }

  return score;
}

function selectReferenceCases(
  styleCases: StyleCase[],
  request: GenerationRequest,
  sourcePacks: SourcePack[],
  platform: StyleCase["platform"],
  limit: number
): StyleCase[] {
  const signals = gatherRequestSignals(request, sourcePacks);
  const platformCases = styleCases.filter((item) => item.platform === platform);
  const requestedKind = platform === "wechat" ? getRequestedWechatKind(request) : null;
  const typedCases =
    requestedKind === null
      ? platformCases
      : platformCases.filter((item) => inferWechatKindFromCase(item) === requestedKind);
  const fallbackPool = typedCases.length > 0 ? typedCases : platformCases;

  return [...fallbackPool]
    .sort((left, right) => scoreCaseMatch(right, signals, platform) - scoreCaseMatch(left, signals, platform))
    .slice(0, limit);
}

function buildProfileFromCases(styleCases: StyleCase[], existing?: StyleProfile): StyleProfile {
  const representativeCaseIds = styleCases.slice(-6).map((item) => item.id);
  const reusableRules = [
    "开头优先从读者常见误区切入，避免平铺直叙。",
    "正文至少保留一个可截图传播的判断句。",
    "结尾必须给出下一步动作或判断框架。",
    "小红书每张图只负责一个信息点，封面不堆满。"
  ];
  const toneKeywords = detectToneKeywords(styleCases);
  const openingPatterns = collectOpeningPatterns(styleCases);
  const closingPatterns = collectClosingPatterns(styleCases);
  const visualKeywords = collectVisualKeywords(styleCases);
  const signatureSnippets = collectSnippets(styleCases);
  const stats = buildProfileStats(styleCases);
  const audiences = summarizeAudience(styleCases);
  const audienceLine = audiences.length > 0 ? ` 典型读者多为：${audiences.join("、")}。` : "";
  const openingLine =
    openingPatterns.length > 0 ? ` 高频开头方式包括：${openingPatterns.join("、")}。` : "";

  return {
    id: existing?.id ?? makeId("profile"),
    workspaceId: styleCases[0]?.workspaceId ?? "workspace_soda",
    name: existing?.name ?? "最新风格画像",
    creatorLabel: existing?.creatorLabel ?? "Rule Engine Curated",
    toneSummary: `${summarizeTone(styleCases)}${audienceLine}`,
    structureSummary: `${summarizeStructure(styleCases)}${openingLine}`,
    layoutSummary: summarizeLayout(styleCases),
    visualSummary: summarizeVisual(styleCases),
    reusableRules,
    toneKeywords,
    openingPatterns,
    closingPatterns,
    visualKeywords,
    signatureSnippets,
    stats,
    representativeCaseIds,
    updatedAt: timestamp()
  };
}

function buildTitleCandidates(
  request: GenerationRequest,
  engine: RuleEngineSnapshot,
  audienceFallback: string
): string[] {
  return uniqueTop(
    engine.titleFrames.map((frame) => fillFrame(frame, request, audienceFallback)),
    3
  );
}

function chooseActionLine(
  request: GenerationRequest,
  engine: RuleEngineSnapshot
): string {
  const humanConstraint = request.constraints.find((item) => !item.startsWith("文章类型:"));
  return humanConstraint ?? engine.actionFrames[0] ?? "先把最该做的一步定下来。";
}

function buildArgumentSections(facts: string[], request: GenerationRequest): string[] {
  const selectedFacts = facts.slice(0, 3);
  if (selectedFacts.length === 0) {
    return [
      `如果资料还不够完整，最好的写法不是硬下结论，而是先把${request.topic}最关键的判断框架搭出来。`,
      "先告诉读者：这件事真正要看的不是表面热度，而是项目定位、申请门槛和资源匹配度。",
      "等你补齐一手资料之后，再把结论写得更具体，会比现在直接下判断稳得多。"
    ];
  }

  return selectedFacts.map((fact, index) => {
    const prefix = ["第一", "第二", "第三"][index] ?? `第${index + 1}`;
    return `${prefix}，资料里最值得抓住的信号是：${fact}。这一点真正重要的，不只是“信息本身”，而是它会直接影响读者如何判断这件事值不值得投入、适不适合自己、下一步该怎么准备。`;
  });
}

function buildWechatArticleWithRules(
  request: GenerationRequest,
  profile: StyleProfile,
  sourcePacks: SourcePack[],
  referenceCases: StyleCase[],
  version: number,
  engine: RuleEngineSnapshot
): GeneratedArticle {
  const requestedKind = getRequestedWechatKind(request);
  const facts = sourcePacks.flatMap((item) => item.extractedFacts).slice(0, 6);
  const titleCandidates = uniqueTop(
    [
      ...getKindSpecificTitleFrames(requestedKind).map((frame) =>
        fillFrame(frame, request, referenceCases[0]?.audience ?? request.audience)
      ),
      ...buildTitleCandidates(request, engine, referenceCases[0]?.audience ?? request.audience)
    ],
    3
  );
  const openingPattern = referenceCases[0]?.openingPattern ?? engine.openingPatterns[0] ?? "先抛误区，再切入判断";
  const closingPattern = referenceCases[0]?.closingPattern ?? engine.closingPatterns[0] ?? "落到行动建议";
  const signatureSnippet =
    facts.length > 0
      ? referenceCases[0]?.highlightSnippet ?? engine.signatureSnippets[0] ?? "真正重要的，不是表面动作，而是背后的判断。"
      : "资料不足时，先别急着下判断。";
  const argumentSections = buildArgumentSections(facts, request);
  const structure = getKindSpecificStructure(requestedKind);
  const factBullets = facts.length > 0 ? facts.map((fact) => `- ${fact}`).join("\n") : "- 资料包尚少，建议补充更多原始信息。";
  const referencesLine =
    referenceCases.length > 0
      ? referenceCases.map((item) => `《${item.title}》`).join("、")
      : "当前风格规则";
  const referenceTitles = uniqueTop(referenceCases.map((item) => item.title), 3);
  const referenceOpenings = uniqueTop(referenceCases.map((item) => item.openingPattern), 2);
  const referenceClosings = uniqueTop(referenceCases.map((item) => item.closingPattern), 2);
  const actionLine = chooseActionLine(request, engine);

  const sectionTwo =
    requestedKind === "介绍型"
      ? `这类文章的重点不是直接下结论，而是先帮读者理解 ${request.topic} 的真实背景、研究对象和它在更大领域里的位置。`
      : requestedKind === "营销型"
        ? `这类文章要先把现实难度和读者焦虑说清楚，再展示你手里真实存在的资源、案例和陪跑能力。`
        : `这类文章的重点是把复杂问题拆成步骤，让读者看完以后知道先做什么、后做什么、哪里最容易出错。`;

  const sectionThree =
    requestedKind === "介绍型"
      ? `这里建议重点回答“谁适合、谁不适合、为什么现在值得关注”这几个问题，让读者产生更清晰的自我判断。`
      : requestedKind === "营销型"
        ? `这一部分要把顾问背景、过往成果、支持方式、服务边界说清楚，避免只有口号没有证据。`
        : `这一部分优先把最常见的误区和信息盲点点出来，让内容不只是步骤清单，而是更像过来人的路线图。`;

  const markdown = `# ${titleCandidates[0]}

> ${signatureSnippet}

## 先把误区说清楚

关于${request.topic}，很多人的第一反应是先搜信息、先赶进度、先把动作做满。但这类话题最怕的，恰恰不是做得慢，而是在还没判断清楚之前就先投入了很多时间。真正更有用的写法，是先把问题立住，再回头看资料里到底释放了什么信号。

## 这次资料里，真正值得抓住的信号

${factBullets}

## ${structure.secondHeading}

${sectionTwo}如果把这部分写成公众号文章，重点不在于把所有信息堆满，而在于先帮读者理解：这件事到底是什么、为什么它会在现在这个时间点被讨论、以及它和读者原先理解的差别在哪里。

## ${structure.thirdHeading}

${sectionThree}

## ${structure.fourthHeading}

${argumentSections.join("\n\n")}

## ${structure.closingLabel}

如果这次你只带走一个判断，那我希望是：面对${request.topic}，不要先急着兴奋，也不要先急着否定，而是先把判断标准写出来。它是不是值得关注，往往不取决于“名头大不大”，而取决于它的定位、门槛、资源和你的目标是否真的对得上。下一步，就从“${actionLine}”开始。`;

  return {
    id: makeId("article"),
    requestId: request.id,
    title: titleCandidates[0],
    summary: `基于案例检索和风格规则生成的公众号成稿，围绕${request.topic}按“误区 - 信号 - 判断 - 行动”展开。`,
    markdown,
    titleCandidates,
    heroImageSuggestions: [
      `主视觉延续${profile.visualKeywords.slice(0, 4).join("、")}，中心只放一个判断句。`,
      "画面尽量保持纸张感、留白和 editorial 构图，不做复杂插画。"
    ],
    version,
    provider: "rule-engine",
    model: "case-compiled-v1",
    createdAt: timestamp()
  };
}

async function buildWechatArticle(
  request: GenerationRequest,
  profile: StyleProfile,
  sourcePacks: SourcePack[],
  referenceCases: StyleCase[],
  version: number,
  engine: RuleEngineSnapshot
): Promise<GeneratedArticle> {
  if (isOpenAIEnabled()) {
    try {
      const { draft, model } = await generateWechatArticleWithOpenAI({
        request,
        profile,
        sourcePacks,
        referenceCases
      });

      return {
        id: makeId("article"),
        requestId: request.id,
        title: draft.title,
        summary: draft.summary,
        markdown: draft.markdown,
        titleCandidates: draft.titleCandidates.length > 0 ? draft.titleCandidates : [draft.title],
        heroImageSuggestions:
          draft.heroImageSuggestions.length > 0
            ? draft.heroImageSuggestions
            : [
                `主视觉延续${profile.visualKeywords.slice(0, 4).join("、")}，中心只放一个判断句。`,
                "画面尽量保持纸张感、留白和 editorial 构图，不做复杂插画。"
              ],
        version,
        provider: "openai",
        model,
        createdAt: timestamp()
      };
    } catch (error) {
      console.error("OpenAI article generation failed, falling back to rule engine.", error);
    }
  }

  return buildWechatArticleWithRules(
    request,
    profile,
    sourcePacks,
    referenceCases,
    version,
    engine
  );
}

function slideRoleLabel(role: SlideRole): string {
  const labels: Record<SlideRole, string> = {
    cover: "封面",
    detail: "拆解",
    quote: "重点句",
    process: "方法",
    ending: "收束"
  };
  return labels[role];
}

function buildSlideDrafts(
  request: GenerationRequest,
  profile: StyleProfile,
  sourcePacks: SourcePack[],
  referenceCases: StyleCase[],
  engine: RuleEngineSnapshot
) {
  const roles: SlideRole[] = ["cover", "detail", "quote", "process", "ending"];
  const facts = sourcePacks.flatMap((item) => item.extractedFacts).slice(0, 4);
  const coverTemplate = engine.xhsHeadlineFrames[0] ?? "{{topic}}：先别急着更努力";
  const supportHeadline = referenceCases[0]?.highlightSnippet || engine.signatureSnippets[0] || "先把判断坐标立住";
  const captionFrames = engine.xhsCaptionFrames;

  return roles.map((role, index) => {
    const fallbackHeadline =
      role === "cover"
        ? fillFrame(coverTemplate, request, request.audience)
        : role === "quote"
          ? supportHeadline
          : role === "ending"
            ? `关于${request.topic}，先把动作收回到今天`
            : `${slideRoleLabel(role)}：${facts[index - 1] ?? request.topic}`;

    const fallbackCaption =
      role === "cover"
        ? captionFrames[0] ?? `很多人做${request.topic}时，最先加的是动作量，最少做的是判断。`
        : role === "quote"
          ? `这一张只保留一句最像你的判断句：${supportHeadline}`
          : role === "ending"
            ? `最后一张回到行动层：${chooseActionLine(request, engine)}`
            : `围绕“${facts[index - 1] ?? request.topic}”拆一个单独信息点，让每张图只负责一个判断。`;

    return {
      role,
      headline: fallbackHeadline,
      caption: fallbackCaption,
      visualPrompt: `小红书${slideRoleLabel(role)}图。主题：“${fallbackHeadline}”。延续${profile.visualKeywords.join("、")}，强调${profile.visualSummary}`
    };
  });
}

function buildImageAsset(
  request: GenerationRequest,
  profile: StyleProfile,
  index: number,
  slideDraft: { role: SlideRole; headline: string; caption: string; visualPrompt: string }
): GeneratedImageAsset {
  const palettes = [
    ["#f7f1e8", "#111111", "#ff6b57"],
    ["#f4eee2", "#2b2b2b", "#d6624f"],
    ["#f6f0e6", "#151515", "#2d6b63"]
  ];

  return {
    id: makeId("slide"),
    requestId: request.id,
    role: slideDraft.role,
    headline: slideDraft.headline,
    caption: slideDraft.caption,
    visualPrompt: slideDraft.visualPrompt,
    palette: palettes[index % palettes.length],
    aspectRatio: "3:4",
    provider: "rule-engine",
    model: "case-compiled-v1",
    createdAt: timestamp()
  };
}

function buildXhsPost(
  request: GenerationRequest,
  slides: GeneratedImageAsset[],
  profile: StyleProfile,
  referenceCases: StyleCase[],
  engine: RuleEngineSnapshot
): GeneratedXhsPost {
  const openingPattern = referenceCases[0]?.openingPattern ?? engine.openingPatterns[0] ?? "先共情，再给判断";
  const captionLead =
    engine.xhsCaptionFrames[0] ?? `很多人做${request.topic}时，最先加的是动作量，最少做的是判断。`;

  return {
    id: makeId("xhs"),
    requestId: request.id,
    title: fillFrame(engine.xhsHeadlineFrames[0] ?? "{{topic}}：先把判断坐标立住", request, request.audience),
    caption: `${captionLead}\n\n这组图按“${openingPattern}”的顺序展开，先帮读者停下来，再告诉他该看哪几个信号、该把动作收回到哪里。`,
    slideIds: slides.map((slide) => slide.id),
    publishingNotes: [
      "封面一次只讲一个判断，不堆满信息。",
      `视觉继续沿用：${profile.visualKeywords.join("、")}。`,
      "每一张图只负责一个信息点，文案尽量短句、可截图、能停留。"
    ],
    provider: "rule-engine",
    model: "case-compiled-v1",
    createdAt: timestamp()
  };
}

async function persistRuleEngine(styleCases: StyleCase[], profile: StyleProfile) {
  const snapshot = buildRuleEngineSnapshot(styleCases, profile);
  await writeStyleEngineArtifact(snapshot);
  return snapshot;
}

export async function rebuildStyleProfile(profileId?: string) {
  const store = await mutateStore((current) => {
    const existing = profileId
      ? current.styleProfiles.find((item) => item.id === profileId)
      : current.styleProfiles[0];

    const nextProfile = buildProfileFromCases(current.styleCases, existing);
    const remaining = current.styleProfiles.filter((item) => item.id !== nextProfile.id);

    return {
      ...current,
      styleProfiles: [nextProfile, ...remaining]
    };
  });

  await persistRuleEngine(store.styleCases, store.styleProfiles[0]);
  revalidatePath("/");
  revalidatePath("/style-library");
  return store.styleProfiles[0];
}

export async function createStyleCase(input: CreateStyleCaseInput): Promise<StyleCase> {
  let created: StyleCase | null = null;

  const store = await mutateStore((current) => {
    created = {
      id: makeId("case"),
      workspaceId: current.workspace.id,
      title: input.title,
      type: input.type,
      platform: input.platform,
      content: input.content,
      notes: input.notes,
      tags: input.tags,
      audience: input.audience,
      openingPattern: input.openingPattern,
      closingPattern: input.closingPattern,
      highlightSnippet: input.highlightSnippet,
      visualKeywords: input.visualKeywords,
      createdByMemberId: input.createdByMemberId,
      createdAt: timestamp(),
      sourceName: input.sourceName,
      assetFileName: input.assetFileName
    };

    return {
      ...current,
      styleCases: [created!, ...current.styleCases]
    };
  });

  if (store.styleProfiles[0]) {
    await persistRuleEngine(store.styleCases, store.styleProfiles[0]);
  }
  revalidatePath("/style-library");
  return created!;
}

export async function createSourcePack(input: CreateSourcePackInput): Promise<SourcePack> {
  let created: SourcePack | null = null;

  await mutateStore((current) => {
    const extractedFacts = input.extractedFacts ?? collectTopFacts(`${input.rawText}\n${input.notes}`);
    const status = input.status ?? (input.rawText.trim() && extractedFacts.length > 0 ? "ready" : "needs_review");
    created = {
      id: makeId("source"),
      workspaceId: current.workspace.id,
      title: input.title,
      topic: input.topic,
      sourceType: input.sourceType,
      rawText: input.rawText,
      notes: input.notes,
      extractedFacts,
      createdByMemberId: input.createdByMemberId,
      createdAt: timestamp(),
      status,
      url: input.url,
      sourceName: input.sourceName
    };

    return {
      ...current,
      sourcePacks: [created!, ...current.sourcePacks]
    };
  });

  revalidatePath("/");
  revalidatePath("/create");
  return created!;
}

async function materializeGeneration(
  store: WorkbenchStore,
  request: GenerationRequest
): Promise<{
  article: GeneratedArticle;
  xhsPost: GeneratedXhsPost;
  slides: GeneratedImageAsset[];
}> {
  const profile =
    store.styleProfiles.find((item) => item.id === request.styleProfileId) ?? store.styleProfiles[0];
  const sourcePacks = store.sourcePacks.filter((item) => request.sourcePackIds.includes(item.id));
  const effectiveSourcePacks = sourcePacks.filter(
    (item) => item.status === "ready" && item.extractedFacts.length > 0
  );
  const engine = buildRuleEngineSnapshot(store.styleCases, profile);
  const retrievalPacks = effectiveSourcePacks;
  const wechatCases = selectReferenceCases(store.styleCases, request, retrievalPacks, "wechat", 3);
  const xhsCases = selectReferenceCases(store.styleCases, request, retrievalPacks, "xiaohongshu", 3);
  const existingVersions = store.generatedArticles.filter((item) => item.requestId === request.id).length;

  const article = await buildWechatArticle(
    request,
    profile,
    retrievalPacks,
    wechatCases,
    existingVersions + 1,
    engine
  );
  const slideDrafts = buildSlideDrafts(request, profile, retrievalPacks, xhsCases, engine);
  const slides = slideDrafts.map((draft, index) => buildImageAsset(request, profile, index, draft));
  const xhsPost = buildXhsPost(request, slides, profile, xhsCases, engine);

  return { article, xhsPost, slides };
}

export async function createGeneration(input: CreateGenerationInput): Promise<GenerationRequest> {
  let created: GenerationRequest | null = null;

  await mutateStore(async (current) => {
    created = {
      id: makeId("request"),
      workspaceId: current.workspace.id,
      styleProfileId: input.styleProfileId,
      sourcePackIds: input.sourcePackIds,
      topic: input.topic,
      audience: input.audience,
      outputTarget: input.outputTarget,
      status: "processing",
      constraints: input.constraints,
      createdByMemberId: input.createdByMemberId,
      createdAt: timestamp()
    };

    const nextStore: WorkbenchStore = {
      ...current,
      generationRequests: [created!, ...current.generationRequests]
    };

    const { article, xhsPost, slides } = await materializeGeneration(nextStore, created!);
    created!.status = "completed";
    created!.completedAt = timestamp();

    return {
      ...nextStore,
      generationRequests: [created!, ...nextStore.generationRequests.filter((item) => item.id !== created!.id)],
      generatedArticles: [article, ...nextStore.generatedArticles],
      generatedImageAssets: [...slides, ...nextStore.generatedImageAssets],
      generatedXhsPosts: [xhsPost, ...nextStore.generatedXhsPosts]
    };
  });

  revalidatePath("/");
  revalidatePath("/create");
  revalidatePath(`/generations/${created!.id}`);
  return created!;
}

export async function regenerateGeneration(requestId: string): Promise<void> {
  await mutateStore(async (current) => {
    const request = current.generationRequests.find((item) => item.id === requestId);
    if (!request) {
      return current;
    }

    const { article, xhsPost, slides } = await materializeGeneration(current, request);

    return {
      ...current,
      generatedArticles: [article, ...current.generatedArticles],
      generatedImageAssets: [...slides, ...current.generatedImageAssets],
      generatedXhsPosts: [
        xhsPost,
        ...current.generatedXhsPosts.filter((item) => item.requestId !== requestId)
      ]
    };
  });

  revalidatePath(`/generations/${requestId}`);
}

export async function createFeedback(
  requestId: string,
  targetId: string,
  contentType: FeedbackRecord["contentType"],
  verdict: FeedbackRecord["verdict"],
  comment: string,
  createdByMemberId: string
) {
  await mutateStore((current) => {
    const record: FeedbackRecord = {
      id: makeId("feedback"),
      requestId,
      targetId,
      contentType,
      verdict,
      comment,
      createdByMemberId,
      createdAt: timestamp()
    };

    return {
      ...current,
      feedbackRecords: [record, ...current.feedbackRecords]
    };
  });

  revalidatePath(`/generations/${requestId}`);
}

export async function getDashboardData() {
  const store = await readStore();

  return {
    workspace: store.workspace,
    members: store.members,
    styleProfile: store.styleProfiles[0],
    aiMode: getGenerationModeLabel(),
    metrics: {
      styleCases: store.styleCases.length,
      sourcePacks: store.sourcePacks.length,
      generations: store.generationRequests.length,
      feedback: store.feedbackRecords.length
    },
    recentRequests: store.generationRequests.slice(0, 4),
    recentCases: store.styleCases.slice(0, 4)
  };
}

export async function getStyleLibraryData() {
  const store = await readStore();
  return {
    profile: store.styleProfiles[0],
    cases: store.styleCases,
    members: store.members,
    caseMetrics: buildProfileStats(store.styleCases)
  };
}

export async function getCreatePageData() {
  const store = await readStore();
  return {
    aiMode: getGenerationModeLabel(),
    styleProfiles: store.styleProfiles,
    sourcePacks: store.sourcePacks.slice(0, 8)
  };
}

export async function getGenerationDetail(requestId: string) {
  const store = await readStore();
  const request = store.generationRequests.find((item) => item.id === requestId);

  if (!request) {
    return null;
  }

  const articles = store.generatedArticles
    .filter((item) => item.requestId === requestId)
    .sort((a, b) => b.version - a.version);
  const xhsPost = store.generatedXhsPosts.find((item) => item.requestId === requestId) ?? null;
  const slides = store.generatedImageAssets.filter((item) => item.requestId === requestId);
  const feedback = store.feedbackRecords.filter((item) => item.requestId === requestId);
  const sourcePacks = store.sourcePacks.filter((item) => request.sourcePackIds.includes(item.id));
  const styleProfile =
    store.styleProfiles.find((item) => item.id === request.styleProfileId) ?? store.styleProfiles[0];

  return {
    request,
    articles,
    xhsPost,
    slides,
    feedback,
    sourcePacks,
    styleProfile
  };
}

export async function importUrlSource(url: string, topic: string, createdByMemberId: string) {
  try {
    const response = await fetch(url, { cache: "no-store" });
    const html = await response.text();
    const extracted = extractReadableHtml(html);
    const rawText = extracted.text.slice(0, 5000);
    const facts = collectTopFacts(rawText);
    const assessment = assessImportedSource(topic, extracted.title, rawText, facts);

    return createSourcePack({
      title: extracted.title || `${topic} 资讯网页`,
      topic,
      sourceType: "url",
      rawText,
      notes: `${assessment.note} 来源：${url}`,
      createdByMemberId,
      extractedFacts: facts,
      status: assessment.status,
      url
    });
  } catch {
    return createSourcePack({
      title: `${topic} 资讯网页`,
      topic,
      sourceType: "url",
      rawText: "",
      notes: `自动抓取失败，请手动补充网页摘要：${url}`,
      createdByMemberId,
      url
    });
  }
}

export function parseTags(rawValue: string | string[]): string[] {
  return normalizeTags(rawValue);
}
