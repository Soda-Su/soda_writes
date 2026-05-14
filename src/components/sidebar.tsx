import Link from "next/link";

interface SidebarProps {
  memberName: string;
  memberTitle: string;
}

const items = [
  { href: "/", label: "总览" },
  { href: "/style-library", label: "风格库" },
  { href: "/create", label: "创作台" }
];

export function Sidebar({ memberName, memberTitle }: SidebarProps) {
  return (
    <aside className="sidebar">
      <div className="sidebar-brand">
        <p className="sidebar-kicker">Soda Writes</p>
        <h1>内容工作台</h1>
        <p>把创作者经验沉淀成可复用的风格资产。</p>
      </div>

      <nav className="sidebar-nav" aria-label="Workspace">
        {items.map((item) => (
          <Link key={item.href} className="sidebar-link" href={item.href}>
            {item.label}
          </Link>
        ))}
      </nav>

      <div className="sidebar-member">
        <span className="sidebar-member-dot" />
        <div>
          <p>{memberName}</p>
          <span>{memberTitle}</span>
        </div>
      </div>
    </aside>
  );
}

