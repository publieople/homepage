import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { ThemeScript } from "@/components/theme-script";

const geist = Geist({ variable: "--font-geist", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

const DESCRIPTION =
  "把复杂技术拆成能跑的方案：AI 应用工程、团队基建、开源工具与深度写作。";

// 只写页面上已公开、能核实的信息：姓名、站点、GitHub、公开邮箱。不含院校信息。
const PERSON_LD = {
  "@context": "https://schema.org",
  "@type": "Person",
  name: "冯周杰",
  alternateName: "人民公仆 / Publieople",
  url: "https://www.for-people.cn/",
  email: "mailto:z2631792752@gmail.com",
  jobTitle: "AI 应用工程 · 技术负责人",
  sameAs: ["https://github.com/publieople", "https://blog.for-people.cn/"],
};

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
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "32x32", type: "image/x-icon" },
      { url: "/icon.svg", type: "image/svg+xml" },
    ],
    apple: [{ url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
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
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(PERSON_LD) }}
        />
      </head>
      <body className="frame">{children}</body>
    </html>
  );
}
