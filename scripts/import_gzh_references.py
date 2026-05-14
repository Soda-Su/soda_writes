import json
import os
import re
import subprocess
import uuid
from datetime import datetime, timezone
from pathlib import Path

ROOT = "/Users/su/Desktop/_projects/07_soda_writes"
PDF_ROOT = os.path.join(ROOT, "_references", "_gzh")
STORE_PATH = os.path.join(ROOT, "storage", "runtime-store.json")
STYLE_ENGINE_PATH = os.path.join(ROOT, "storage", "style-engine.json")
SWIFT_SCRIPT = os.path.join(ROOT, "scripts", "extract_pdf_text.swift")


def now_iso():
    return datetime.now(timezone.utc).isoformat().replace("+00:00", "Z")


def make_id(prefix: str) -> str:
    return f"{prefix}_{uuid.uuid4().hex[:8]}"


def infer_kind(file_name: str) -> str:
    if file_name.startswith("介绍型"):
        return "介绍型"
    if file_name.startswith("营销型"):
        return "营销型"
    return "干货型"


def strip_prefix(file_name: str) -> str:
    return re.sub(r"\.pdf$", "", re.sub(r"^(介绍型|干货型|营销型)\s*-\s*", "", file_name))


def extract_text(pdf_path: str) -> str:
    proc = subprocess.run(
        ["/usr/bin/swift", SWIFT_SCRIPT, pdf_path],
        cwd=ROOT,
        env={**os.environ, "HOME": "/tmp", "SWIFT_MODULE_CACHE_PATH": "/tmp/swift-module-cache"},
        capture_output=True,
        text=True,
        check=True,
    )
    parts = re.split(r"---PAGE:\d+---", proc.stdout)
    pages = [p.strip() for p in parts if p.strip() and p.strip() != "PAGES:0" and p.strip() != "<EMPTY>"]
    if pages and pages[0].startswith("PAGES:"):
        pages = pages[1:]
    return "\n\n".join(pages)


def infer_opening(kind: str) -> str:
    return {
        "介绍型": "从项目/领域疑问切入，再给背景铺垫",
        "干货型": "从申请痛点切入，再给方法拆解",
        "营销型": "先亮结果或资源，再进入证明",
    }[kind]


def infer_closing(kind: str) -> str:
    return {
        "介绍型": "回到适合人群与行动建议",
        "干货型": "回到执行建议或课程/资源入口",
        "营销型": "回到服务价值并推动咨询转化",
    }[kind]


def infer_audience(kind: str) -> str:
    return {
        "介绍型": "对具体项目或研究方向感兴趣的申请者",
        "干货型": "正在准备申请或提升科研能力的同学",
        "营销型": "有申请、科研或求职咨询需求的潜在学员",
    }[kind]


def pick_highlight(text: str) -> str:
    parts = [p.strip() for p in re.split(r"[\n。！？!?\r]", text) if len(p.strip()) >= 16]
    return parts[0] if parts else ""


def unique_top(items, limit=6):
    seen = []
    for item in items:
        item = (item or "").strip()
        if item and item not in seen:
            seen.append(item)
    return seen[:limit]


def detect_tone_keywords(style_cases):
    corpus = "\n".join(
        f"{item.get('content', '')}\n{item.get('notes', '')}\n{' '.join(item.get('tags', []))}"
        for item in style_cases
    )
    pairs = [
        ("真诚", bool(re.search(r"真诚|坦诚|实话", corpus))),
        ("判断感", bool(re.search(r"判断|值得|不值得|坐标", corpus))),
        ("共情", bool(re.search(r"焦虑|很多人|如果你也", corpus))),
        ("克制", bool(re.search(r"克制|不过度|不煽情", corpus))),
        ("口语化", bool(re.search(r"我后来发现|我更想|很多人问我", corpus))),
        ("行动导向", bool(re.search(r"行动|今天就去|下一步", corpus))),
    ]
    return [label for label, matched in pairs if matched]


def summarize_tone(style_cases):
    corpus = "\n".join(f"{item.get('title', '')} {item.get('content', '')} {item.get('notes', '')}" for item in style_cases)
    signals = [
        "擅长先拆误区，再给判断" if ("误解" in corpus or "不是" in corpus) else "偏直接给判断",
        "带有第一人称共情视角" if ("我后来发现" in corpus or "我更想" in corpus) else "偏客观总结",
        "结尾会主动推动读者行动" if ("行动" in corpus or "今天就去" in corpus) else "结尾更偏观点收束",
    ]
    return f"整体语气真诚克制、判断感明确，{'，'.join(signals)}。"


def summarize_structure(style_cases):
    markdown_cases = [item for item in style_cases if item.get("type") == "wechat_markdown"]
    heading_heavy = any("## " in item.get("content", "") for item in markdown_cases)
    has_quote = any("> " in item.get("content", "") for item in markdown_cases)
    parts = [
        "长文结构偏“标题判断句 + 二级标题拆解”" if heading_heavy else "长文结构偏连贯叙述",
        "会插入可截图传播的重点句" if has_quote else "更少使用重点句引用",
        "常见顺序是先说误区，再拆原因，最后给行动建议",
    ]
    return "，".join(parts)


def summarize_layout(style_cases):
    short_para = False
    for item in style_cases:
        for line in item.get("content", "").split("\n"):
            line = line.strip()
            if line and len(line) < 28:
                short_para = True
                break
        if short_para:
            break
    return (
        "版式偏短段落、快节奏阅读，公众号适合保留留白和重点句，小红书适合单屏单观点。"
        if short_para
        else "版式偏完整段落，但仍适合通过小标题和列表增强扫描体验。"
    )


def summarize_visual(style_cases):
    image_notes = " ".join(
        f"{item.get('content', '')} {item.get('notes', '')}"
        for item in style_cases
        if item.get("type") == "xhs_image"
    )
    if not image_notes:
        return "视觉样例不足，建议继续补充历史封面图来稳定色板和信息层级。"
    if "米白" in image_notes:
        return "视觉基调偏米白纸张底、番茄红强调、墨黑正文，强调 editorial 留白和大标题。"
    return f"视觉上偏向：{image_notes[:96]}。"


def summarize_audience(style_cases):
    return unique_top([item.get("audience", "") for item in style_cases if item.get("audience") and item.get("audience") != "未标注受众"], 4)


def collect_opening_patterns(style_cases):
    patterns = unique_top([item.get("openingPattern", "") for item in style_cases if item.get("openingPattern") and item.get("openingPattern") != "未标注开头方式"], 4)
    return patterns or ["先抛读者误区或常见焦虑", "用提问句切入", "直接给出判断"]


def collect_closing_patterns(style_cases):
    patterns = unique_top([item.get("closingPattern", "") for item in style_cases if item.get("closingPattern") and item.get("closingPattern") != "未标注收束方式"], 4)
    return patterns or ["落到行动建议", "用总结句收束"]


def collect_visual_keywords(style_cases):
    keywords = []
    for item in style_cases:
      keywords.extend(item.get("visualKeywords", []))
      keywords.extend(item.get("tags", []))
    return unique_top(keywords, 10)


def collect_snippets(style_cases):
    snippets = []
    for item in style_cases:
        if item.get("highlightSnippet"):
            snippets.append(item["highlightSnippet"])
        for part in re.split(r"[\n。！？!?\r]", item.get("content", "")):
            part = part.strip()
            if len(part) >= 16:
                snippets.append(part)
                break
    return unique_top(snippets, 6)


def build_profile_stats(style_cases):
    return {
        "totalCases": len(style_cases),
        "wechatCases": sum(1 for item in style_cases if item.get("platform") == "wechat"),
        "xiaohongshuCases": sum(1 for item in style_cases if item.get("platform") == "xiaohongshu"),
        "markdownCases": sum(1 for item in style_cases if item.get("type") == "wechat_markdown"),
        "visualCases": sum(1 for item in style_cases if item.get("type") == "xhs_image"),
    }


def build_title_frames(style_cases):
    title_signals = []
    for item in style_cases:
        title = item.get("title", "")
        if "不是" in title:
            title_signals.append("关于{{topic}}，真正拉开差距的，不是更用力，而是更会判断")
        elif "为什么" in title:
            title_signals.append("为什么做{{topic}}的人，最后拼的不是动作量")
        else:
            title_signals.append("如果你也在做{{topic}}，这几个判断会更重要")
    return unique_top(title_signals + [
        "关于{{topic}}，我更想提醒的是先把判断坐标立住",
        "做{{topic}}时，先别急着更努力",
        "写给{{audience}}：关于{{topic}}，真正该先想清楚的 3 件事",
    ], 5)


def build_style_engine(style_cases, profile):
    return {
        "id": f"engine_{style_cases[0].get('workspaceId', 'workspace_soda')}",
        "workspaceId": style_cases[0].get("workspaceId", "workspace_soda"),
        "updatedAt": now_iso(),
        "toneKeywords": profile["toneKeywords"],
        "reusableRules": profile["reusableRules"],
        "openingPatterns": profile["openingPatterns"],
        "closingPatterns": profile["closingPatterns"],
        "visualKeywords": profile["visualKeywords"],
        "signatureSnippets": profile["signatureSnippets"],
        "titleFrames": build_title_frames(style_cases),
        "paragraphMoves": unique_top(profile["openingPatterns"] + profile["closingPatterns"] + ["先共情读者的焦虑，再切入判断", "先摆误区，再拆资料里的关键信号"], 8),
        "xhsHeadlineFrames": ["{{topic}}：先别急着做更多", "{{topic}}：真正该补的不是动作量", "{{topic}}：这 5 张图只想帮你把判断坐标立住"],
        "xhsCaptionFrames": ["很多人做{{topic}}时，最先加的是动作量，最少做的是判断。", "如果你最近也在被{{topic}}困住，这组图送给你。"],
        "actionFrames": ["今天就先停掉一个低价值动作。", "先把真正要判断的标准写出来。", "下一步，不是加量，而是先校准方向。"],
        "referenceCaseIds": [item["id"] for item in style_cases[:10]],
    }


with open(STORE_PATH, "r", encoding="utf-8") as f:
    store = json.load(f)

existing_sources = {item.get("sourceName") for item in store.get("styleCases", [])}
created = []

for file_name in sorted(os.listdir(PDF_ROOT)):
    if not file_name.endswith(".pdf") or file_name in existing_sources:
        continue
    pdf_path = os.path.join(PDF_ROOT, file_name)
    kind = infer_kind(file_name)
    text = extract_text(pdf_path)
    created.append(
        {
            "id": make_id("case"),
            "workspaceId": store["workspace"]["id"],
            "title": strip_prefix(file_name),
            "type": "wechat_markdown",
            "platform": "wechat",
            "content": text,
            "notes": f"由公众号参考库导入，文章类型：{kind}",
            "tags": ["公众号", kind],
            "audience": infer_audience(kind),
            "openingPattern": infer_opening(kind),
            "closingPattern": infer_closing(kind),
            "highlightSnippet": pick_highlight(text),
            "visualKeywords": ["小标题", "短段落", "重点句"],
            "createdByMemberId": "member_su",
            "createdAt": now_iso(),
            "sourceName": file_name,
        }
    )

store["styleCases"] = created + store.get("styleCases", [])

style_cases = store["styleCases"]
tone_keywords = detect_tone_keywords(style_cases)
opening_patterns = collect_opening_patterns(style_cases)
closing_patterns = collect_closing_patterns(style_cases)
visual_keywords = collect_visual_keywords(style_cases)
signature_snippets = collect_snippets(style_cases)
audiences = summarize_audience(style_cases)
profile = {
    "id": store["styleProfiles"][0]["id"] if store.get("styleProfiles") else make_id("profile"),
    "workspaceId": store["workspace"]["id"],
    "name": store["styleProfiles"][0]["name"] if store.get("styleProfiles") else "最新风格画像",
    "creatorLabel": "Rule Engine Curated",
    "toneSummary": summarize_tone(style_cases) + (f" 典型读者多为：{'、'.join(audiences)}。" if audiences else ""),
    "structureSummary": summarize_structure(style_cases) + (f" 高频开头方式包括：{'、'.join(opening_patterns)}。" if opening_patterns else ""),
    "layoutSummary": summarize_layout(style_cases),
    "visualSummary": summarize_visual(style_cases),
    "reusableRules": [
        "开头优先从读者常见误区切入，避免平铺直叙。",
        "正文至少保留一个可截图传播的判断句。",
        "结尾必须给出下一步动作或判断框架。",
        "小红书每张图只负责一个信息点，封面不堆满。",
    ],
    "toneKeywords": tone_keywords,
    "openingPatterns": opening_patterns,
    "closingPatterns": closing_patterns,
    "visualKeywords": visual_keywords,
    "signatureSnippets": signature_snippets,
    "stats": build_profile_stats(style_cases),
    "representativeCaseIds": [item["id"] for item in style_cases[:6]],
    "updatedAt": now_iso(),
}
store["styleProfiles"] = [profile]

with open(STORE_PATH, "w", encoding="utf-8") as f:
    json.dump(store, f, ensure_ascii=False, indent=2)

style_engine = build_style_engine(style_cases, profile)
with open(STYLE_ENGINE_PATH, "w", encoding="utf-8") as f:
    json.dump(style_engine, f, ensure_ascii=False, indent=2)

print(f"Imported {len(created)} gzh reference articles and rebuilt style profile.")
