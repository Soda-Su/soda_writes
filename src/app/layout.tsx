import type { Metadata } from "next";

import "@/app/globals.css";

export const metadata: Metadata = {
  title: "Soda Writes",
  description: "创作者风格学习与内容生成工作台"
};

export default function RootLayout({
  children
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN">
      <body>{children}</body>
    </html>
  );
}

