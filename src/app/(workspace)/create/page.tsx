import { createGenerationAction } from "@/app/(workspace)/actions";
import { getCreatePageData } from "@/lib/workbench";
import { SubmitButton } from "@/components/submit-button";

export default async function CreatePage({
  searchParams
}: {
  searchParams?: Promise<{ error?: string }>;
}) {
  const { aiMode, styleProfiles, sourcePacks } = await getCreatePageData();
  const resolvedSearchParams = searchParams ? await searchParams : undefined;
  const errorMessage = resolvedSearchParams?.error;

  return (
    <div className="content-grid">
      <section className="page-heading">
        <p className="eyebrow">Create</p>
        <h2>把新话题、资料包和网页线索，直接变成公众号成稿与小红书图文结果。</h2>
        <p>
          这个入口默认采用结构化表单。你可以同时提供手动资料、资讯网页和本地文件，系统会自动整理成 source packs。
        </p>
        <div className="meta-row">
          <span className="meta-pill">当前生成引擎：{aiMode}</span>
        </div>
        {errorMessage ? (
          <div
            style={{
              marginTop: "16px",
              padding: "14px 16px",
              borderRadius: "18px",
              background: "rgba(255, 107, 87, 0.12)",
              color: "#8b2f22",
              maxWidth: "760px"
            }}
          >
            {errorMessage}
          </div>
        ) : null}
      </section>

      <section className="two-column">
        <article className="panel">
          <div className="panel-header">
            <div>
              <p className="eyebrow">Generation Request</p>
              <h3>创建内容任务</h3>
            </div>
          </div>

          <form action={createGenerationAction} className="form-stack">
            <label className="form-field">
              <span>新话题</span>
              <input name="topic" placeholder="例如：内容创作者如何建立判断力" required />
            </label>
            <label className="form-field">
              <span>公众号文章类型</span>
              <select defaultValue="干货型" name="wechatArticleKind">
                <option value="介绍型">介绍型</option>
                <option value="干货型">干货型</option>
                <option value="营销型">营销型</option>
              </select>
            </label>
            <label className="form-field">
              <span>目标读者</span>
              <input name="audience" placeholder="例如：做公众号和小红书的个人品牌创作者" />
            </label>
            <label className="form-field">
              <span>风格画像</span>
              <select defaultValue={styleProfiles[0]?.id} name="styleProfileId">
                {styleProfiles.map((profile) => (
                  <option key={profile.id} value={profile.id}>
                    {profile.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="form-field">
              <span>输出目标</span>
              <select defaultValue="both" name="outputTarget">
                <option value="both">公众号 + 小红书</option>
                <option value="wechat">仅公众号</option>
                <option value="xiaohongshu">仅小红书</option>
              </select>
            </label>
            <label className="form-field">
              <span>资料说明</span>
              <textarea
                name="notes"
                placeholder="粘贴采访纪要、要点摘录、品牌背景、事实信息。"
                rows={8}
              />
            </label>
            <label className="form-field">
              <span>资讯网页（可填 1-3 个）</span>
              <textarea
                name="urls"
                placeholder={"每行一个链接，例如：\nhttps://example.com/announcement\nhttps://example.com/program-faq"}
                rows={4}
              />
            </label>
            <label className="form-field">
              <span>补充文件</span>
              <input name="file" type="file" />
            </label>
            <label className="form-field">
              <span>额外约束</span>
              <input
                name="constraints"
                placeholder="例如：要有明确行动建议，避免空泛鸡汤，标题别太长"
              />
            </label>
            <div className="form-actions">
              <SubmitButton className="primary-button" label="生成内容" pendingLabel="正在生成..." />
            </div>
          </form>
        </article>

        <article className="panel">
          <div className="panel-header">
            <div>
              <p className="eyebrow">Available Source Packs</p>
              <h3>最近资料包</h3>
            </div>
          </div>

          {sourcePacks.length === 0 ? (
            <p className="empty">你提交创作任务后，系统会自动把资料整理成 source packs 并记录在这里。</p>
          ) : (
            <ul className="case-list">
              {sourcePacks.map((pack) => (
                <li key={pack.id} className="case-item">
                  <div className="split-header">
                    <div>
                      <h4>{pack.title}</h4>
                      <p>{pack.topic}</p>
                    </div>
                    <span className="meta-pill">{pack.sourceType}</span>
                  </div>
                  <p>{pack.extractedFacts.join(" / ")}</p>
                </li>
              ))}
            </ul>
          )}
        </article>
      </section>
    </div>
  );
}
