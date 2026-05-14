import Link from "next/link";

export default function NotFound() {
  return (
    <main className="login-shell">
      <section className="panel" style={{ maxWidth: 560 }}>
        <p className="eyebrow">Not Found</p>
        <h1 style={{ marginTop: 0 }}>这个页面不存在，或者这条生成记录已经被移走了。</h1>
        <p>你可以回到工作台首页，继续查看风格库、创作台或最近生成结果。</p>
        <Link className="primary-button" href="/">
          回到工作台
        </Link>
      </section>
    </main>
  );
}
