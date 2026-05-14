import Image from "next/image";
import { notFound } from "next/navigation";

import {
  regenerateGenerationAction,
  submitFeedbackAction
} from "@/app/(workspace)/actions";
import { getGenerationDetail } from "@/lib/workbench";
import { MarkdownPreview } from "@/components/markdown-preview";
import { SubmitButton } from "@/components/submit-button";

export default async function GenerationDetailPage({
  params
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const detail = await getGenerationDetail(id);

  if (!detail) {
    notFound();
  }

  const latestArticle = detail.articles[0];

  return (
    <div className="content-grid">
      <section className="page-heading">
        <p className="eyebrow">Generation Result</p>
        <h2>{detail.request.topic}</h2>
        <p>
          面向 {detail.request.audience} · 输出目标 {detail.request.outputTarget}
        </p>
        <div className="meta-row">
          {detail.request.constraints.map((item) => (
            <span key={item} className="meta-pill">
              {item}
            </span>
          ))}
        </div>
      </section>

      <section className="detail-grid">
        <article className="panel">
          <div className="panel-header">
            <div>
              <p className="eyebrow">WeChat Article</p>
              <h3>{latestArticle?.title}</h3>
              {latestArticle?.provider ? (
                <div className="meta-row">
                  <span className="meta-pill">来源：{latestArticle.provider}</span>
                  {latestArticle.model ? (
                    <span className="meta-pill">引擎版本：{latestArticle.model}</span>
                  ) : null}
                </div>
              ) : null}
            </div>
            <form action={regenerateGenerationAction}>
              <input name="requestId" type="hidden" value={detail.request.id} />
              <SubmitButton className="secondary-button" label="生成修订版" />
            </form>
          </div>

          {latestArticle ? (
            <div className="stack">
              <MarkdownPreview markdown={latestArticle.markdown} />

              <div>
                <h4>标题备选</h4>
                <div className="pill-row">
                  {latestArticle.titleCandidates.map((title) => (
                    <span key={title} className="pill">
                      {title}
                    </span>
                  ))}
                </div>
              </div>

              <div>
                <h4>原始 Markdown</h4>
                <pre className="code-block">{latestArticle.markdown}</pre>
              </div>
            </div>
          ) : (
            <p className="empty">还没有文章版本。</p>
          )}
        </article>

        <article className="panel">
          <div className="panel-header">
            <div>
              <p className="eyebrow">Xiaohongshu Gallery</p>
              <h3>{detail.xhsPost?.title ?? "小红书内容"}</h3>
              {detail.xhsPost?.provider ? (
                <div className="meta-row">
                  <span className="meta-pill">来源：{detail.xhsPost.provider}</span>
                  {detail.xhsPost.model ? (
                    <span className="meta-pill">引擎版本：{detail.xhsPost.model}</span>
                  ) : null}
                </div>
              ) : null}
            </div>
          </div>

          {detail.slides.length === 0 ? (
            <p className="empty">还没有图片结果。</p>
          ) : (
            <div className="gallery">
              {detail.slides.map((slide) => (
                <div key={slide.id}>
                  <div className="poster">
                    <Image
                      alt={slide.headline}
                      fill
                      sizes="(max-width: 1080px) 100vw, 50vw"
                      src={`/api/generated-images/${slide.id}`}
                      unoptimized
                    />
                  </div>
                  <div className="poster-caption">
                    <h4>{slide.headline}</h4>
                    <p>{slide.caption}</p>
                  </div>
                </div>
              ))}
            </div>
          )}

          {detail.xhsPost ? (
            <div className="stack">
              <div>
                <h4>配文</h4>
                <pre className="code-block">{detail.xhsPost.caption}</pre>
              </div>
              <div>
                <h4>发布备注</h4>
                <ul className="rule-list">
                  {detail.xhsPost.publishingNotes.map((note) => (
                    <li key={note} className="case-item">
                      {note}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          ) : null}
        </article>
      </section>

      <section className="two-column">
        <article className="panel">
          <div className="panel-header">
            <div>
              <p className="eyebrow">Source Packs</p>
              <h3>本次创作上下文</h3>
            </div>
          </div>
          <ul className="case-list">
            {detail.sourcePacks.map((pack) => (
              <li key={pack.id} className="case-item">
                <div className="split-header">
                  <div>
                    <h4>{pack.title}</h4>
                    <p>{pack.sourceType}</p>
                  </div>
                  <span className="meta-pill">{pack.status}</span>
                </div>
                <p>{pack.extractedFacts.join(" / ")}</p>
              </li>
            ))}
          </ul>
        </article>

        <article className="panel">
          <div className="panel-header">
            <div>
              <p className="eyebrow">Feedback Loop</p>
              <h3>记录人工反馈</h3>
            </div>
          </div>

          <form action={submitFeedbackAction} className="form-stack">
            <input name="requestId" type="hidden" value={detail.request.id} />
            <input name="articleTargetId" type="hidden" value={latestArticle?.id ?? detail.request.id} />
            <input name="xhsTargetId" type="hidden" value={detail.xhsPost?.id ?? detail.request.id} />
            <label className="form-field">
              <span>反馈对象</span>
              <select defaultValue="wechat_article" name="contentType">
                <option value="wechat_article">公众号成稿</option>
                <option value="xiaohongshu_post">小红书内容</option>
              </select>
            </label>
            <label className="form-field">
              <span>判断</span>
              <select defaultValue="on_brand" name="verdict">
                <option value="on_brand">像我的风格</option>
                <option value="usable">基本可用</option>
                <option value="needs_revision">需要修订</option>
                <option value="off_brand">不像我的风格</option>
              </select>
            </label>
            <label className="form-field">
              <span>备注</span>
              <textarea
                name="comment"
                placeholder="例如：标题不错，但结尾动作建议还不够具体。"
                rows={5}
              />
            </label>
            <div className="form-actions">
              <SubmitButton className="primary-button" label="保存反馈" />
            </div>
          </form>

          <ul className="feedback-list">
            {detail.feedback.map((record) => (
              <li key={record.id} className="feedback-item">
                <h4>{record.verdict}</h4>
                <p>{record.comment || "未填写备注。"}</p>
              </li>
            ))}
          </ul>
        </article>
      </section>

      <section className="panel">
        <div className="panel-header">
          <div>
            <p className="eyebrow">Version History</p>
            <h3>版本回看</h3>
          </div>
        </div>
        <ul className="version-list">
          {detail.articles.map((article) => (
            <li key={article.id} className="version-item">
              <h4>V{article.version}</h4>
              <p>{article.summary}</p>
              <time>{article.createdAt}</time>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
