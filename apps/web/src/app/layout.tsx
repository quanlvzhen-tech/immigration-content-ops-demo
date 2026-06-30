import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "移民法规内容中台 Demo",
  description: "AI Agent + RAG + DeepSeek 的海外身份规划内容运营 demo",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="zh-CN">
      <body>{children}</body>
    </html>
  );
}

