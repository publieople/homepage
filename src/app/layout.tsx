import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { ThemeScript } from "@/components/theme-script";

const geist = Geist({ variable: "--font-geist", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

const DESCRIPTION =
  "把复杂技术拆成能跑的方案：AI 应用工程、团队基建、开源工具与深度写作。";

export const metadata: Metadata = {
  metadataBase: new URL("https://www.for-people.cn"),
  title: "人民公仆 | 为人民服务",
  description: DESCRIPTION,
  keywords: [
    "人民公仆",
    "Publieople",
    "AI 应用工程",
    "团队技术负责人",
    "DeepSeek Harness",
    "开源工具",
    "技术博客",
  ],
  authors: [{ name: "人民公仆 / Publieople", url: "https://www.for-people.cn" }],
  alternates: { canonical: "https://www.for-people.cn/" },
  openGraph: {
    title: "人民公仆 | 为人民服务",
    description: DESCRIPTION,
    type: "website",
    locale: "zh_CN",
    url: "https://www.for-people.cn/",
    siteName: "人民公仆 / Publieople",
    images: [{ url: "/og.png", width: 1200, height: 630 }],
  },
  twitter: {
    card: "summary_large_image",
    title: "人民公仆 | 为人民服务",
    description: DESCRIPTION,
    images: ["/og.png"],
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f4f4f0" },
    { media: "(prefers-color-scheme: dark)", color: "#0b0b0c" },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="zh-CN"
      data-theme="dark"
      data-accent="blue"
      data-motion="showcase"
      className={`${geist.variable} ${geistMono.variable} js`}
      suppressHydrationWarning
    >
      <head>
        <ThemeScript />
      </head>
      <body className="frame">{children}</body>
    </html>
  );
}
