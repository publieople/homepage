import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, ExternalLink, Mail } from "lucide-react";
import { GithubIcon } from "@/components/sections/github-icon";

export const metadata: Metadata = {
  title: "简历 | 人民公仆",
  description:
    "冯周杰（人民公仆 / Publieople）的在线简历：人工智能本科在读，具身智能实验室终端服务部，AI 工具链与智能体应用方向。",
  alternates: { canonical: "https://www.for-people.cn/resume/" },
};

const profile = {
  name: "冯周杰",
  position: "AI 应用工程 · 部门技术负责人（31 人）",
  summary:
    "带 31 人、4 个方向组，能把 4×A10 集群上的模型服务一路交付到前端页面。",
  email: "z2631792752@gmail.com",
  github: "https://github.com/publieople",
};

// Three-second read: what he can do, each backed by a number.
const capabilities = [
  { label: "AI 工程", line: "Agent 编排 · 多模型接入与降级 · 推理部署", metric: "4×A10 集群" },
  { label: "全栈交付", line: "Next.js · React · TypeScript · 飞书开放平台", metric: "2 个自研系统上线" },
  { label: "团队与规范", line: "4 组 31 人 · 七周课程 · 任务看板与验收", metric: "31 人 / 4 组" },
];

const education = [
  {
    school: "上海中侨职业技术大学",
    degree: "本科 · 人工智能",
    time: "2024 — 至今",
    detail: "主修机器学习、深度学习、计算机视觉、自然语言处理。",
  },
];

const experience = [
  {
    org: "上海中侨具身智能研究所 · 终端服务部",
    role: "部长 · 部门管理与技术负责人",
    time: "2024 — 至今",
    points: [
      "带 4 个方向组（Agent / ComfyUI / 服务器 / 知识库）共 31 人，定分工、周任务与验收标准。",
      "管 4×A10 推理集群，部署 ComfyUI / Ollama / vLLM，支撑 LLM + TTS + ASR 全链路。",
      "自研部门任务看板：飞书鉴权、AI 初审、值班签到与按人逾期判定。",
    ],
  },
];

const skills = [
  { name: "AI 工程", detail: "Agent 编排（Hermes / OpenClaw）· 多模型接入与降级 · 推理部署（Ollama / vLLM / ComfyUI）" },
  { name: "全栈交付", detail: "Next.js 16 · React 19 · TypeScript · Tailwind · Vue · shadcn/ui / Magic UI" },
  { name: "基础设施", detail: "Linux · Docker · systemd · HAProxy · Cloudflare 通配证书 · 飞书开放平台" },
];

const projects = [
  {
    name: "部门任务看板",
    meta: "2025 — 至今 · 主导设计与开发",
    desc: "31 人、4 个方向组的任务流转系统，替代微信群派活。",
  },
  {
    name: "个人主页与博客自动化",
    meta: "2026 · 设计 / 开发 / 运维",
    desc: "六屏整页分页的静态站，博客卡片随发布自动更新。",
  },
  {
    name: "DeepSeek Harness 插件生态",
    meta: "2026 — 至今 · 开源作者",
    desc: "三个开源插件：插件更新、原生音视频理解、插件注册表。",
  },
  {
    name: "个人 AI Agent 生态",
    meta: "2025 — 至今 · 独立搭建",
    desc: "以 Hermes Agent 与 OpenClaw 为核心的工作台，沉淀 100+ Skills。",
  },
];

const awards = [
  { name: "上海市大学生计算机应用能力大赛（第十八届）", level: "三等奖", year: "2026" },
  { name: "上海市职业院校学生技能大赛 · 人工智能赛道本科组", level: "二等奖", year: "2026" },
  { name: "MCM/ICM 美国大学生数学建模竞赛", level: "成功参与奖", year: "2026" },
  { name: "中青杯二等 · 五一建模二等 · 数维杯三等 · 工行杯三等", level: "", year: "2024-2025" },
];

function Eyebrow({ children }: { children: React.ReactNode }) {
  return (
    <p className="font-mono text-[10px] tracking-[0.2em] uppercase text-primary/70 mb-3">
      {children}
    </p>
  );
}

export default function ResumePage() {
  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-40 border-b border-border/40 bg-background/70 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-3xl items-center justify-between px-6">
          <Link
            href="/"
            className="group inline-flex items-center gap-2 text-xs font-[300] text-muted-foreground/60 transition-colors hover:text-foreground"
          >
            <ArrowLeft className="size-3.5 transition-transform group-hover:-translate-x-0.5" />
            返回主页
          </Link>
          <span className="font-mono text-[10px] tracking-[0.2em] uppercase text-muted-foreground/40">
            /resume
          </span>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-6 py-16 sm:py-20">
        <section>
          <h1 className="text-4xl sm:text-5xl font-[300] tracking-[-0.02em] text-foreground">
            {profile.name}
          </h1>
          <p className="mt-3 font-mono text-xs tracking-[0.14em] uppercase text-primary/80">
            {profile.position}
          </p>

          {/* Three-second read: the three things an interviewer should remember,
              each anchored to a number. Details live in the sections below. */}
          <div className="mt-8 grid gap-3 sm:grid-cols-3">
            {capabilities.map((c) => (
              <div
                key={c.label}
                className="rounded-xl border border-border bg-card/40 p-4 transition-colors hover:border-primary/30"
              >
                <p className="font-mono text-[10px] tracking-[0.16em] uppercase text-primary/70">
                  {c.label}
                </p>
                <p className="mt-2 text-[13px] font-[300] leading-relaxed text-muted-foreground/80">
                  {c.line}
                </p>
                <p className="mt-2 font-mono text-[10px] tracking-[0.06em] text-muted-foreground/40">
                  {c.metric}
                </p>
              </div>
            ))}
          </div>

          <p className="mt-6 text-sm font-[300] leading-[1.85] text-muted-foreground">
            {profile.summary}
          </p>
          <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-[300] text-muted-foreground/60">
            <a
              href={`mailto:${profile.email}`}
              className="inline-flex items-center gap-1.5 transition-colors hover:text-foreground"
            >
              <Mail className="size-3.5" />
              {profile.email}
            </a>
            <a
              href={profile.github}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 transition-colors hover:text-foreground"
            >
              <GithubIcon className="size-3.5" />
              github.com/publieople
            </a>
          </div>
        </section>

        <hr className="my-12 border-border/40" />

        <section>
          <Eyebrow>/ education</Eyebrow>
          {education.map((item) => (
            <div key={item.school} className="flex flex-col gap-1 sm:flex-row sm:justify-between">
              <div>
                <h2 className="text-base font-[400] text-foreground">{item.school}</h2>
                <p className="mt-1 text-sm font-[300] text-muted-foreground/70">{item.degree}</p>
              </div>
              <span className="font-mono text-[10px] tracking-[0.1em] text-muted-foreground/40 sm:pt-1">
                {item.time}
              </span>
            </div>
          ))}
          <p className="mt-3 text-xs font-[300] leading-relaxed text-muted-foreground/50">
            {education[0].detail}
          </p>
        </section>

        <hr className="my-12 border-border/40" />

        <section>
          <Eyebrow>/ experience</Eyebrow>
          {experience.map((item) => (
            <div key={item.org}>
              <div className="flex flex-col gap-1 sm:flex-row sm:justify-between">
                <div>
                  <h2 className="text-base font-[400] text-foreground">{item.org}</h2>
                  <p className="mt-1 text-sm font-[300] text-muted-foreground/70">{item.role}</p>
                </div>
                <span className="font-mono text-[10px] tracking-[0.1em] text-muted-foreground/40 sm:pt-1">
                  {item.time}
                </span>
              </div>
              <ul className="mt-4 space-y-2.5">
                {item.points.map((p) => (
                  <li key={p} className="flex gap-3 text-sm font-[300] leading-[1.8] text-muted-foreground/80">
                    <span className="mt-[9px] size-1 shrink-0 rounded-full bg-primary/40" />
                    <span>{p}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </section>

        <hr className="my-12 border-border/40" />

        <section>
          <Eyebrow>/ projects</Eyebrow>
          <div className="grid gap-3 sm:grid-cols-2">
            {projects.map((p) => (
              <div
                key={p.name}
                className="rounded-xl border border-border bg-card/50 p-4 transition-colors hover:border-primary/30"
              >
                <h3 className="text-sm font-[400] text-foreground">{p.name}</h3>
                <p className="mt-1 font-mono text-[10px] tracking-[0.06em] text-muted-foreground/40">
                  {p.meta}
                </p>
                <p className="mt-2.5 text-xs font-[300] leading-relaxed text-muted-foreground/60">
                  {p.desc}
                </p>
              </div>
            ))}
          </div>
        </section>

        <hr className="my-12 border-border/40" />

        <section>
          <Eyebrow>/ stack</Eyebrow>
          <dl className="space-y-3">
            {skills.map((s) => (
              <div key={s.name} className="flex flex-col gap-1 sm:flex-row sm:gap-6">
                <dt className="shrink-0 text-sm font-[400] text-foreground sm:w-24">{s.name}</dt>
                <dd className="text-xs font-[300] leading-relaxed text-muted-foreground/60">
                  {s.detail}
                </dd>
              </div>
            ))}
          </dl>
        </section>

        <hr className="my-12 border-border/40" />

        <section>
          <Eyebrow>/ awards</Eyebrow>
          <ul className="space-y-2.5">
            {awards.map((a) => (
              <li key={a.name} className="flex items-baseline justify-between gap-4">
                <span className="text-sm font-[300] text-muted-foreground/80">{a.name}</span>
                <span className="shrink-0 font-mono text-[10px] tracking-[0.08em] text-muted-foreground/45">
                  {a.level ? `${a.level} · ${a.year}` : a.year}
                </span>
              </li>
            ))}
          </ul>
        </section>

        <div className="mt-16 flex flex-wrap items-center gap-3">
          <a
            href="https://visiky.github.io/resume?user=publieople"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 rounded-md border border-border px-4 py-2 text-xs font-[300] text-muted-foreground/70 transition-colors hover:border-primary/30 hover:text-foreground"
          >
            经典版在线简历
            <ExternalLink className="size-3 opacity-50" />
          </a>
          <a
            href="mailto:z2631792752@gmail.com"
            className="inline-flex items-center gap-2 rounded-md border border-border px-4 py-2 text-xs font-[300] text-muted-foreground/70 transition-colors hover:border-primary/30 hover:text-foreground"
          >
            <Mail className="size-3 opacity-50" />
            联系我
          </a>
        </div>
      </main>

      <footer className="border-t border-border/40 px-6 py-8">
        <p className="mx-auto max-w-3xl text-[10px] font-[300] text-muted-foreground/30">
          © {new Date().getFullYear()} 人民公仆 / Publieople
        </p>
      </footer>
    </div>
  );
}
