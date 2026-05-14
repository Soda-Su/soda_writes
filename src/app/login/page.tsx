import { redirect } from "next/navigation";

import { signInAction } from "@/app/login/actions";
import { getCurrentMember } from "@/lib/auth";
import { readStore } from "@/lib/store";
import { SubmitButton } from "@/components/submit-button";

export default async function LoginPage() {
  const current = await getCurrentMember();
  if (current) {
    redirect("/");
  }

  const store = await readStore();

  return (
    <main className="login-shell">
      <section className="login-card">
        <div className="login-poster">
          <p className="eyebrow">Soda Writes Studio</p>
          <h1>把创作者经验变成团队可复用的内容系统。</h1>
          <p>
            这个 MVP 用来沉淀你的公众号和小红书风格样例，并把新话题快速转成公众号成稿与小红书图文结果。
          </p>

          <div className="login-grid">
            <div>
              <strong>风格库</strong>
              <span>导入文章与视觉样例，重建风格画像。</span>
            </div>
            <div>
              <strong>创作台</strong>
              <span>喂入资料包、网页和约束，一次生成两种内容。</span>
            </div>
            <div>
              <strong>结果台</strong>
              <span>预览 Markdown、浏览配图、记录反馈并迭代版本。</span>
            </div>
          </div>
        </div>

        <form action={signInAction} className="login-form">
          <div>
            <p className="eyebrow">Team Sign-in</p>
            <h2>选择一个成员身份进入工作台</h2>
            <p>
              第一版不做复杂权限，所有成员共享同一个 workspace 和风格资产。
            </p>
          </div>

          <label>
            <span>成员</span>
            <select defaultValue={store.members[0]?.id} name="memberId">
              {store.members.map((member) => (
                <option key={member.id} value={member.id}>
                  {member.name} · {member.title}
                </option>
              ))}
            </select>
          </label>

          <SubmitButton className="primary-button" label="进入工作台" pendingLabel="进入中..." />
        </form>
      </section>
    </main>
  );
}

