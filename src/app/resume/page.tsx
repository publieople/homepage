import type { Metadata } from "next";
import Link from "next/link";
import { Monogram } from "@/components/monogram";
import { ResumeTools } from "@/components/resume-tools";

export const metadata: Metadata = {
  title: "简历 | 人民公仆",
  description:
    "脱敏版简历：AI 应用工程与全栈交付方向、技术栈、公开项目与竞赛获奖。",
  alternates: { canonical: "https://www.for-people.cn/resume/" },
};

/** 三秒能读完的方向；细节在下面的清单里 */
const DIRS = [
  { k: "AI 工程", v: "Agent 编排 · 多模型接入与降级 · 推理部署（Ollama / vLLM / ComfyUI）" },
  { k: "全栈交付", v: "Next.js · React · TypeScript · 静态站与自写设计系统" },
  { k: "基建与运维", v: "私有化部署 · Docker · systemd · CI 与发布自动化" },
];

const PROJECTS = [
  {
    k: "前端设计博物馆",
    v: "44 条设计词条、五个展厅的中英双语索引站，参数实时可调、提示词一键复制。",
    link: "仓库",
    href: "https://github.com/publieople/design-museum",
  },
  {
    k: "OneFeed",
    v: "一屏刷完七个平台的信息流聚合器，本地运行不需登录，配 AI 追问单条内容。",
    link: "仓库",
    href: "https://github.com/publieople/onefeed",
  },
  {
    k: "DeepSeek Harness 插件生态",
    v: "五个开源插件：自动更新、长会话离屏渲染、模型管理、配置包导入导出、开机自启。",
    link: "插件市场",
    href: "https://dsh.works/awesome-dsh-plugins/",
  },
  {
    k: "个人主页与博客",
    v: "静态站 + 蓝图线稿动效；博客持续更新技术文章与踩坑记录。",
    link: "博客",
    href: "https://blog.for-people.cn/",
  },
];

const STACK = [
  { k: "AI 工程", v: "Agent 编排 · 多模型接入与降级 · 推理部署（Ollama / vLLM / ComfyUI）" },
  { k: "全栈", v: "Next.js 16 · React 19 · TypeScript · Vue · 自写 CSS 设计系统" },
  { k: "基建", v: "Linux · Docker · systemd · Cloudflare · 私有化部署" },
  { k: "工程规范", v: "验收标准 · 规范与文档沉淀 · 交接与回滚路径" },
];

const AWARDS = [
  { k: "挑战杯创业计划竞赛", v: "上海市一等奖 · 2026" },
  { k: "上海市计算机应用能力大赛", v: "三等奖 · 2026" },
  { k: "人工智能赛道学生技能大赛", v: "二等奖 · 2026" },
  { k: "数学建模与应用类竞赛", v: "二等奖 / 三等奖 · 2024 — 2025" },
];

export default function ResumePage() {
  return (
    <>
      <header className="resume__bar">
        <div className="wrap">
          <Link href="/" className="resume__brand" aria-label="人民公仆, 返回主页">
            <Monogram className="brand__mark" />
            <span className="note note--ink">人民公仆</span>
          </Link>
          <div className="tools">
            <ResumeTools />
            <Link href="/" className="note resume__link">
              ← 返回主页
            </Link>
          </div>
        </div>
      </header>

      <main className="resume__main wrap">
        <h1 className="resume__title">冯周杰</h1>
        <p className="resume__role">AI 应用工程 · 技术负责人</p>
        <p className="lead resume__lead">
          习惯把复杂问题拆成能验证的小步，再一件一件跑通；喜欢把踩过的坑整理成规范和工具，让后来的人不必重来一遍。
        </p>
        <div className="resume__contact">
          <a href="mailto:z2631792752@gmail.com" className="resume__link">
            z2631792752@gmail.com
          </a>
          <a href="https://github.com/publieople" target="_blank" rel="noopener noreferrer" className="resume__link">
            github.com/publieople ↗
          </a>
        </div>

        <section className="resume__cards">
          {DIRS.map((d) => (
            <div key={d.k}>
              <h3>{d.k}</h3>
              <p>{d.v}</p>
            </div>
          ))}
        </section>

        <section className="resume__sec">
          <p className="note note--ink">/ 公开项目</p>
          <dl>
            {PROJECTS.map((p) => (
              <div className="resume__row" key={p.k}>
                <dt>{p.k}</dt>
                <dd>
                  {p.v}{" "}
                  <a href={p.href} target="_blank" rel="noopener noreferrer" className="resume__link">
                    {p.link} ↗
                  </a>
                </dd>
              </div>
            ))}
          </dl>
        </section>

        <section className="resume__sec">
          <p className="note note--ink">/ 技术栈</p>
          <dl>
            {STACK.map((s) => (
              <div className="resume__row" key={s.k}>
                <dt>{s.k}</dt>
                <dd>{s.v}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section className="resume__sec">
          <p className="note note--ink">/ 竞赛与建模</p>
          <dl>
            {AWARDS.map((a) => (
              <div className="resume__row" key={a.k}>
                <dt>{a.k}</dt>
                <dd>{a.v}</dd>
              </div>
            ))}
          </dl>
        </section>

        <div className="resume__contact" style={{ marginTop: "clamp(40px,5vw,72px)" }}>
          <a href="mailto:z2631792752@gmail.com" className="resume__link">
            联系我
          </a>
          <a href="https://github.com/publieople" target="_blank" rel="noopener noreferrer" className="resume__link">
            GitHub ↗
          </a>
        </div>
      </main>

      <footer className="resume__foot wrap">
        <p className="note">© 2026 人民公仆 / Publieople · MIT</p>
      </footer>
    </>
  );
}
