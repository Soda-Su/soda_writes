import { requireMember } from "@/lib/auth";
import { Sidebar } from "@/components/sidebar";

export default async function WorkspaceLayout({
  children
}: {
  children: React.ReactNode;
}) {
  const member = await requireMember();

  return (
    <div className="app-shell">
      <div className="workspace">
        <Sidebar memberName={member.name} memberTitle={member.title} />
        <main className="workspace-main">{children}</main>
      </div>
    </div>
  );
}

