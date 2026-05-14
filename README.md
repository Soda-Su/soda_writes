# Soda Writes

一个面向团队共用的创作者内容工作台 MVP。它能沉淀公众号/小红书样例，生成风格画像，并基于新话题资料包产出公众号 Markdown 成稿和小红书图文脚本。

## 当前实现

- `Next.js App Router` 工作台界面
- 登录占位流程（团队成员切换）
- 样例库导入：文章正文、图片样例说明、文本文件与图片文件
- 批量导入：支持多篇文章文件、多张历史封面图一起导入
- 样例精标：受众、开头方式、结尾方式、代表性句子、视觉关键词
- 风格画像重建：语言、结构、版式、视觉四个维度 + 高频关键词/套路/代表句
- 创作台：资料说明、资讯链接、文件附件、目标受众、输出约束
- 结果台：公众号 Markdown 预览、小红书图片画廊、版本历史、反馈记录
- 公众号 AI 生成：优先用 OpenAI 结合风格画像与资料包生成公众号正文，失败时自动回退到规则引擎
- 规则引擎：根据你的历史案例编译出固定风格规则，生成兜底公众号稿和小红书内容
- 关键 HTTP 接口：
  - `POST /style-cases/import`
  - `POST /style-cases/import-batch`
  - `POST /style-profiles/rebuild`
  - `POST /source-packs/import-url`
  - `POST /generation-requests`
  - `GET /generation-requests/:id`
  - `POST /generated-content/:id/feedback`

## 技术说明

- 当前仓库用本地 JSON 文件存储运行数据，便于直接跑起 MVP。
- 数据模型严格按未来 `Postgres` 迁移的实体设计，后续可以把 `src/lib/store.ts` 替换成数据库适配器。
- 小红书图片目前默认用“风格化 storyboard 图片”生成，保证在没有外部模型密钥时也能完整演示流程。
- 公众号正文支持可选 OpenAI 接入：配置 `.env.local` 后优先走模型生成，未配置时自动回退到规则引擎。

## 本地运行

需要 Node.js 20+。

```bash
npm install
npm run dev
```

打开 [http://localhost:3000](http://localhost:3000)。

## 模型配置

复制环境变量模板：

```bash
cp .env.example .env.local
```

然后填入：

```bash
OPENAI_API_KEY=your_openai_api_key
OPENAI_TEXT_MODEL=gpt-5
```

## 生成说明

系统会把你导入的历史样例编译成一个本地风格引擎快照，写入：

```bash
storage/style-engine.json
```

当前生成逻辑是：

```text
资料清洗 -> 案例检索 -> OpenAI 公众号生成（失败时回退规则稿） -> 小红书规则脚本
```

所以它的效果依赖三件事：样例质量、资料包干净程度、以及你给的新话题信息是否充分。

## 目录

- `src/app`：页面、布局、HTTP 路由、Server Actions
- `src/components`：工作台 UI 组件
- `src/lib`：数据模型、存储、风格分析、生成逻辑
- `storage`：运行时 JSON 数据与上传文件
- `docs/postgres-schema.sql`：后续迁移到 Postgres 的表结构参考
