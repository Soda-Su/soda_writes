import {
  importArticleCaseAction,
  importArticleBatchAction,
  importGzhReferencesAction,
  importVisualCaseAction,
  importVisualBatchAction,
  rebuildStyleProfileAction
} from "@/app/(workspace)/actions";
import { getStyleLibraryData } from "@/lib/workbench";
import { SubmitButton } from "@/components/submit-button";

export default async function StyleLibraryPage() {
  const { profile, cases, caseMetrics } = await getStyleLibraryData();

  return (
    <div className="content-grid">
      <section className="page-heading">
        <p className="eyebrow">Style Library</p>
        <h2>把你的文章案例和封面风格，沉淀成团队可调用的风格资产。</h2>
        <p>
          第一版支持导入正文、Markdown、文本文件和视觉参考图，并生成一份可解释的风格画像。
        </p>
      </section>

      <section className="two-column">
        <article className="panel">
          <div className="panel-header">
            <div>
              <p className="eyebrow">GZH References</p>
              <h3>一键导入公众号参考文章</h3>
            </div>
          </div>

          <p>
            当前已检测到 `_references/_gzh` 中的 9 篇 PDF，可按文件名前缀自动标记为
            `介绍型 / 干货型 / 营销型`，并直接导入为公众号风格案例。
          </p>
          <div className="pill-row">
            <span className="pill">介绍型 2 篇</span>
            <span className="pill">干货型 4 篇</span>
            <span className="pill">营销型 3 篇</span>
          </div>
          <form action={importGzhReferencesAction} className="form-actions">
            <SubmitButton className="primary-button" label="导入公众号参考库" />
          </form>
        </article>

        <article className="panel">
          <div className="panel-header">
            <div>
              <p className="eyebrow">Article Cases</p>
              <h3>导入文章样例</h3>
            </div>
          </div>

          <form action={importArticleCaseAction} className="form-stack">
            <label className="form-field">
              <span>样例标题</span>
              <input name="title" placeholder="例如：判断力主题公众号案例" />
            </label>
            <label className="form-field">
              <span>正文内容 / Markdown</span>
              <textarea
                name="content"
                placeholder="粘贴文章正文，或上传 .md / .txt 文件。"
                rows={10}
              />
            </label>
            <label className="form-field">
              <span>补充备注</span>
              <textarea
                name="notes"
                placeholder="写明这篇文章的语气、结构、结尾方式、金句习惯。"
                rows={4}
              />
            </label>
            <label className="form-field">
              <span>标签</span>
              <input name="tags" placeholder="公众号，误区开场，判断句，行动收束" />
            </label>
            <label className="form-field">
              <span>目标读者</span>
              <input name="audience" placeholder="例如：想提升内容判断力的创作者" />
            </label>
            <label className="form-field">
              <span>开头方式</span>
              <input name="openingPattern" placeholder="例如：先摆误区，再切入判断" />
            </label>
            <label className="form-field">
              <span>结尾方式</span>
              <input name="closingPattern" placeholder="例如：落到具体行动建议" />
            </label>
            <label className="form-field">
              <span>代表性句子</span>
              <input name="highlightSnippet" placeholder="例如：真正拉开差距的，不是勤奋，而是判断力。" />
            </label>
            <label className="form-field">
              <span>视觉/排版关键词</span>
              <input name="visualKeywords" placeholder="例如：留白，引用句，短段落" />
            </label>
            <label className="form-field">
              <span>上传文件</span>
              <input accept=".md,.txt,text/plain,text/markdown" name="file" type="file" />
            </label>
            <div className="form-actions">
              <SubmitButton className="primary-button" label="导入文章样例" />
            </div>
          </form>
        </article>

        <article className="panel">
          <div className="panel-header">
            <div>
              <p className="eyebrow">Visual Cases</p>
              <h3>导入小红书视觉样例</h3>
            </div>
          </div>

          <form action={importVisualCaseAction} className="form-stack">
            <label className="form-field">
              <span>样例标题</span>
              <input name="title" placeholder="例如：历史封面风格参考 01" />
            </label>
            <label className="form-field">
              <span>风格说明</span>
              <textarea
                name="content"
                placeholder="描述这张图的标题层级、留白、色板、构图、手写批注感。"
                rows={6}
              />
            </label>
            <label className="form-field">
              <span>备注</span>
              <textarea
                name="notes"
                placeholder="例如：大字只说一个判断、背景偏米白纸张感。"
                rows={4}
              />
            </label>
            <label className="form-field">
              <span>标签</span>
              <input name="tags" placeholder="小红书，封面，米白红黑，留白" />
            </label>
            <label className="form-field">
              <span>目标读者</span>
              <input name="audience" placeholder="例如：正在做小红书的个人创作者" />
            </label>
            <label className="form-field">
              <span>开头方式</span>
              <input name="openingPattern" placeholder="例如：封面即判断句" />
            </label>
            <label className="form-field">
              <span>收束方式</span>
              <input name="closingPattern" placeholder="例如：最后一屏给行动提示" />
            </label>
            <label className="form-field">
              <span>代表性句子</span>
              <input name="highlightSnippet" placeholder="例如：不是更努力，而是更会判断。" />
            </label>
            <label className="form-field">
              <span>视觉关键词</span>
              <input name="visualKeywords" placeholder="例如：米白，番茄红，手写批注，纸张感" />
            </label>
            <label className="form-field">
              <span>上传图片</span>
              <input accept="image/*" name="file" type="file" />
            </label>
            <div className="form-actions">
              <SubmitButton className="primary-button" label="导入视觉样例" />
            </div>
          </form>
        </article>
      </section>

      <section className="two-column">
        <article className="panel">
          <div className="panel-header">
            <div>
              <p className="eyebrow">Batch Import</p>
              <h3>批量导入文章文件</h3>
            </div>
          </div>

          <form action={importArticleBatchAction} className="form-stack">
            <label className="form-field">
              <span>多个文章文件</span>
              <input
                accept=".md,.txt,text/plain,text/markdown"
                multiple
                name="files"
                type="file"
              />
            </label>
            <label className="form-field">
              <span>共享备注</span>
              <textarea
                name="notes"
                placeholder="这批内容的共同特征，例如：都属于判断型长文，结尾带动作建议。"
                rows={4}
              />
            </label>
            <label className="form-field">
              <span>共享标签</span>
              <input name="tags" placeholder="公众号，成长，判断力" />
            </label>
            <label className="form-field">
              <span>目标读者</span>
              <input name="audience" placeholder="例如：内容创业者" />
            </label>
            <label className="form-field">
              <span>开头方式</span>
              <input name="openingPattern" placeholder="例如：先抛问题或误区" />
            </label>
            <label className="form-field">
              <span>结尾方式</span>
              <input name="closingPattern" placeholder="例如：统一落到行动建议" />
            </label>
            <label className="form-field">
              <span>视觉/排版关键词</span>
              <input name="visualKeywords" placeholder="例如：短段落，引用句，小标题" />
            </label>
            <div className="form-actions">
              <SubmitButton className="primary-button" label="批量导入文章" />
            </div>
          </form>
        </article>

        <article className="panel">
          <div className="panel-header">
            <div>
              <p className="eyebrow">Batch Import</p>
              <h3>批量导入视觉参考图</h3>
            </div>
          </div>

          <form action={importVisualBatchAction} className="form-stack">
            <label className="form-field">
              <span>多个图片文件</span>
              <input accept="image/*" multiple name="files" type="file" />
            </label>
            <label className="form-field">
              <span>共享风格说明</span>
              <textarea
                name="content"
                placeholder="例如：这批封面都偏米白背景、大标题、纸张感和红色重点标记。"
                rows={5}
              />
            </label>
            <label className="form-field">
              <span>共享备注</span>
              <textarea
                name="notes"
                placeholder="例如：信息层级统一，大字只讲一个判断。"
                rows={4}
              />
            </label>
            <label className="form-field">
              <span>共享标签</span>
              <input name="tags" placeholder="小红书，封面，留白，米白红黑" />
            </label>
            <label className="form-field">
              <span>目标读者</span>
              <input name="audience" placeholder="例如：内容焦虑中的创作者" />
            </label>
            <label className="form-field">
              <span>开头方式</span>
              <input name="openingPattern" placeholder="例如：封面即判断句" />
            </label>
            <label className="form-field">
              <span>结尾方式</span>
              <input name="closingPattern" placeholder="例如：最后一屏给行动提示" />
            </label>
            <label className="form-field">
              <span>视觉关键词</span>
              <input name="visualKeywords" placeholder="例如：米白，番茄红，手写批注，纸张感" />
            </label>
            <div className="form-actions">
              <SubmitButton className="primary-button" label="批量导入视觉样例" />
            </div>
          </form>
        </article>
      </section>

      <section className="two-column">
        <article className="panel">
          <div className="panel-header">
            <div>
              <p className="eyebrow">Style Profile</p>
              <h3>{profile?.name ?? "暂无风格画像"}</h3>
            </div>
            <form action={rebuildStyleProfileAction}>
              <SubmitButton className="secondary-button" label="重建风格画像" />
            </form>
          </div>

          {profile ? (
            <div className="stack">
              <div className="pill-row">
                <span className="pill">总样例 {profile.stats.totalCases}</span>
                <span className="pill">公众号 {profile.stats.wechatCases}</span>
                <span className="pill">小红书 {profile.stats.xiaohongshuCases}</span>
                <span className="pill">Markdown {profile.stats.markdownCases}</span>
                <span className="pill">视觉图 {profile.stats.visualCases}</span>
              </div>
              <div>
                <h4>语言层</h4>
                <p>{profile.toneSummary}</p>
              </div>
              <div>
                <h4>结构层</h4>
                <p>{profile.structureSummary}</p>
              </div>
              <div>
                <h4>版式层</h4>
                <p>{profile.layoutSummary}</p>
              </div>
              <div>
                <h4>视觉层</h4>
                <p>{profile.visualSummary}</p>
              </div>
              <div>
                <h4>高频语气关键词</h4>
                <div className="pill-row">
                  {profile.toneKeywords.map((item) => (
                    <span key={item} className="pill">
                      {item}
                    </span>
                  ))}
                </div>
              </div>
              <div>
                <h4>高频开头方式</h4>
                <div className="pill-row">
                  {profile.openingPatterns.map((item) => (
                    <span key={item} className="pill">
                      {item}
                    </span>
                  ))}
                </div>
              </div>
              <div>
                <h4>高频收束方式</h4>
                <div className="pill-row">
                  {profile.closingPatterns.map((item) => (
                    <span key={item} className="pill">
                      {item}
                    </span>
                  ))}
                </div>
              </div>
              <div>
                <h4>视觉关键词</h4>
                <div className="pill-row">
                  {profile.visualKeywords.map((item) => (
                    <span key={item} className="pill">
                      {item}
                    </span>
                  ))}
                </div>
              </div>
              <div>
                <h4>代表性句子</h4>
                <ul className="rule-list">
                  {profile.signatureSnippets.map((item) => (
                    <li key={item} className="case-item">
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
              <ul className="rule-list">
                {profile.reusableRules.map((rule) => (
                  <li key={rule} className="case-item">
                    {rule}
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <p className="empty">先导入一些样例，再重建画像。</p>
          )}
        </article>

        <article className="panel">
          <div className="panel-header">
            <div>
              <p className="eyebrow">All Cases</p>
              <h3>已导入样例</h3>
            </div>
          </div>

          <div className="pill-row">
            <span className="pill">总数 {caseMetrics.totalCases}</span>
            <span className="pill">公众号 {caseMetrics.wechatCases}</span>
            <span className="pill">小红书 {caseMetrics.xiaohongshuCases}</span>
          </div>

          <ul className="case-list">
            {cases.map((item) => (
              <li key={item.id} className="case-item">
                <div className="split-header">
                  <div>
                    <h4>{item.title}</h4>
                    <p>
                      {item.platform} · {item.type}
                    </p>
                  </div>
                  <span className="meta-pill">{item.sourceName || "手动输入"}</span>
                </div>
                <p>{item.notes || item.content.slice(0, 120)}</p>
                <div className="meta-row">
                  <span className="meta-pill">受众：{item.audience}</span>
                  <span className="meta-pill">开头：{item.openingPattern}</span>
                  <span className="meta-pill">结尾：{item.closingPattern}</span>
                </div>
                {item.highlightSnippet ? (
                  <p>代表句：{item.highlightSnippet}</p>
                ) : null}
                <div className="tag-row">
                  {item.tags.map((tag) => (
                    <span key={tag} className="tag">
                      {tag}
                    </span>
                  ))}
                  {item.visualKeywords.map((keyword) => (
                    <span key={keyword} className="pill">
                      {keyword}
                    </span>
                  ))}
                </div>
              </li>
            ))}
          </ul>
        </article>
      </section>
    </div>
  );
}
