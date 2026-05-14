import { WorkbenchStore } from "@/lib/types";

const now = "2026-05-10T15:30:00.000Z";

export const seedStore: WorkbenchStore = {
  workspace: {
    id: "workspace_soda",
    name: "Soda Writes Studio",
    description: "面向团队协作的中文内容工作台，统一管理风格资产、素材和成稿版本。",
    contentNorthStar: "把创作者经验沉淀成可复制的选题判断、叙事结构和视觉表达。",
    createdAt: now
  },
  members: [
    {
      id: "member_su",
      workspaceId: "workspace_soda",
      name: "Su",
      email: "su@sodawrites.app",
      title: "主理人",
      accent: "#ff6b57"
    },
    {
      id: "member_lin",
      workspaceId: "workspace_soda",
      name: "Lin",
      email: "lin@sodawrites.app",
      title: "内容编辑",
      accent: "#3c8d7b"
    },
    {
      id: "member_qi",
      workspaceId: "workspace_soda",
      name: "Qi",
      email: "qi@sodawrites.app",
      title: "视觉策划",
      accent: "#2476ff"
    }
  ],
  styleCases: [
    {
      id: "case_wechat_1",
      workspaceId: "workspace_soda",
      title: "把行业趋势写成个人判断的公众号案例",
      type: "wechat_markdown",
      platform: "wechat",
      content:
        "# 为什么真正拉开差距的，不是勤奋，而是判断力\n\n开头我通常不会急着给结论，而是先把大家最常见的误解摆出来。\n\n## 先说结论\n\n很多人以为内容增长靠更高频、更拼命，但真正决定长期上限的，是你如何判断哪些动作值得做。\n\n> 当你开始用判断力分配精力，内容就不会只剩下消耗感。\n\n## 再拆原因\n\n第一，判断力决定选题。第二，判断力决定表达。第三，判断力决定什么时候该停、什么时候该追。\n\n最后一段一定要把读者带回行动层：今天就去删掉一个不值得投入的动作。",
      notes: "语气偏真诚克制，喜欢先拆误区再给结论，结尾一定落到行动建议。",
      tags: ["公众号", "判断力", "结构强", "金句"],
      audience: "想提升内容判断力的创作者",
      openingPattern: "先摆出常见误解，再切入判断",
      closingPattern: "落到具体行动建议",
      highlightSnippet: "当你开始用判断力分配精力，内容就不会只剩下消耗感。",
      visualKeywords: ["留白", "重点句", "引用块"],
      createdByMemberId: "member_su",
      createdAt: now,
      sourceName: "wechat-sample-01.md"
    },
    {
      id: "case_wechat_2",
      workspaceId: "workspace_soda",
      title: "有故事感的成长型文章案例",
      type: "article_text",
      platform: "wechat",
      content:
        "很多人问我，为什么有些账号看上去没有更努力，却能持续写出让人记住的内容。我后来发现，差别不在工具，而在创作者有没有建立自己的观察坐标。没有坐标的人，看到热点只会跟；有坐标的人，看到热点会先判断这件事和自己的表达母题有没有关系。",
      notes: "更像口语聊天，段落不长，但会反复出现“我后来发现”“真正关键的是”这类过桥句。",
      tags: ["口语化", "成长", "观察"],
      audience: "个人品牌创作者",
      openingPattern: "从读者提问切入",
      closingPattern: "回到母题和长期主义",
      highlightSnippet: "没有坐标的人，看到热点只会跟；有坐标的人，会先判断。",
      visualKeywords: ["短段落", "口语感"],
      createdByMemberId: "member_su",
      createdAt: now
    },
    {
      id: "case_xhs_1",
      workspaceId: "workspace_soda",
      title: "小红书封面风格样例",
      type: "xhs_image",
      platform: "xiaohongshu",
      content:
        "封面大字只说一个核心观点：不是更努力，而是更会判断。画面偏米白、番茄红、墨黑，留白多，信息层级清晰。",
      notes: "喜欢纸张感背景、手写批注、1 个重点大标题、2 行辅助说明。",
      tags: ["小红书", "封面", "米白红黑", "留白"],
      audience: "内容焦虑中的创作者",
      openingPattern: "封面即判断句",
      closingPattern: "最后一屏给行动提示",
      highlightSnippet: "不是更努力，而是更会判断。",
      visualKeywords: ["米白", "番茄红", "墨黑", "纸张感", "手写批注"],
      createdByMemberId: "member_qi",
      createdAt: now,
      sourceName: "xhs-cover-reference.jpg",
      assetFileName: "xhs-cover-reference.jpg"
    },
    {
      id: "case_xhs_2",
      workspaceId: "workspace_soda",
      title: "小红书发布文案样例",
      type: "xhs_caption",
      platform: "xiaohongshu",
      content:
        "很多人把“输出”理解成不断发，但我更想提醒的是：先建立你自己的判断坐标。\n\n如果最近你也在焦虑内容没有结果，这 5 张图送给你。",
      notes: "字数短，像对朋友说话，首段先共情，结尾常用“这 5 张图送给你”这类句式。",
      tags: ["小红书", "共情", "短句"],
      audience: "正在做小红书的个人创作者",
      openingPattern: "先共情读者状态",
      closingPattern: "用‘这几张图送给你’收束",
      highlightSnippet: "先建立你自己的判断坐标。",
      visualKeywords: ["短句", "图文联动"],
      createdByMemberId: "member_lin",
      createdAt: now
    }
  ],
  styleProfiles: [
    {
      id: "profile_signature",
      workspaceId: "workspace_soda",
      name: "主理人签名风格",
      creatorLabel: "Su Signature",
      toneSummary: "真诚、判断清晰、不过度煽情，常用“先拆误区，再给行动”的说法方式。",
      structureSummary: "标题偏判断句，开头先摆常见误区，中段拆 3 个原因，结尾落到具体动作。",
      layoutSummary: "公众号会用二级标题、引用句和短段落；小红书封面偏大标题+少量辅助说明。",
      visualSummary: "视觉偏米白纸张底、番茄红强调、墨黑正文，留白感明显，适合有手写批注的 editorial 风格。",
      reusableRules: [
        "开头优先抛出一个读者常见误解。",
        "每篇正文至少出现一个可被截图传播的重点句。",
        "结尾必须收束到可执行动作，而不是停留在观点层。",
        "小红书封面一次只讲一个判断，不堆信息。"
      ],
      toneKeywords: ["真诚", "判断感", "克制", "共情"],
      openingPatterns: ["先摆误区", "从提问切入", "封面即判断句"],
      closingPatterns: ["落到行动建议", "回到长期主义", "用送给你式短句收束"],
      visualKeywords: ["米白", "番茄红", "墨黑", "纸张感", "手写批注", "留白"],
      signatureSnippets: [
        "当你开始用判断力分配精力，内容就不会只剩下消耗感。",
        "先建立你自己的判断坐标。"
      ],
      stats: {
        totalCases: 4,
        wechatCases: 2,
        xiaohongshuCases: 2,
        markdownCases: 1,
        visualCases: 1
      },
      representativeCaseIds: ["case_wechat_1", "case_wechat_2", "case_xhs_1", "case_xhs_2"],
      updatedAt: now
    }
  ],
  sourcePacks: [],
  generationRequests: [],
  generatedArticles: [],
  generatedImageAssets: [],
  generatedXhsPosts: [],
  feedbackRecords: []
};
