import Link from "next/link";

import { getDashboardData } from "@/lib/workbench";

export default async function DashboardPage() {
  const { workspace, styleProfile, aiMode, metrics, recentRequests, recentCases } =
    await getDashboardData();

  return (
    <div className="content-grid">
      <section className="hero">
        <p className="eyebrow">Workspace Overview</p>
        <h2>{workspace.name}</h2>
        <div className="hero-copy">
          <p>
            {workspace.description}
            <br />
            {workspace.contentNorthStar}
          </p>
          <div className="hero-note">
            <strong>当前风格画像</strong>
            <p>{styleProfile?.toneSummary}</p>
            <div className="meta-row">
              <span className="meta-pill">生成引擎：{aiMode}</span>
            </div>
          </div>
        </div>

        <div className="metrics">
          <article className="panel">
            <span className="metric-label">风格样例</span>
            <strong className="metric-value">{metrics.styleCases}</strong>
          </article>
          <article className="panel">
            <span className="metric-label">资料包</span>
            <strong className="metric-value">{metrics.sourcePacks}</strong>
          </article>
          <article className="panel">
            <span className="metric-label">生成任务</span>
            <strong className="metric-value">{metrics.generations}</strong>
          </article>
          <article className="panel">
            <span className="metric-label">反馈条目</span>
            <strong className="metric-value">{metrics.feedback}</strong>
          </article>
        </div>
      </section>

      <section className="panel-grid">
        <article className="panel">
          <div className="panel-header">
            <div>
              <p className="eyebrow">Recent Generations</p>
              <h3>最近生成结果</h3>
            </div>
            <Link className="ghost-button" href="/create">
              新建任务
            </Link>
          </div>

          {recentRequests.length === 0 ? (
            <p className="empty">还没有生成任务，先去创作台跑一次完整流程。</p>
          ) : (
            <ul className="request-list">
              {recentRequests.map((request) => (
                <li key={request.id} className="request-item">
                  <Link href={`/generations/${request.id}`}>
                    <div>
                      <h4>{request.topic}</h4>
                      <p>{request.audience}</p>
                    </div>
                    <span className="meta-pill">{request.outputTarget}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </article>

        <article className="panel">
          <div className="panel-header">
            <div>
              <p className="eyebrow">Style Assets</p>
              <h3>最近导入样例</h3>
            </div>
            <Link className="ghost-button" href="/style-library">
              管理风格库
            </Link>
          </div>

          <ul className="case-list">
            {recentCases.map((item) => (
              <li key={item.id} className="case-item">
                <h4>{item.title}</h4>
                <p>{item.notes || item.content.slice(0, 90)}</p>
                <div className="tag-row">
                  {item.tags.map((tag) => (
                    <span key={tag} className="tag">
                      {tag}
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
