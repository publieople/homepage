"use client";

import feed from "@/data/blog-posts.json";
import github from "@/data/projects.json";

const FACTS = [
  { k: "身份", v: "AI 应用工程 · 技术负责人" },
  { k: "Agent 落地", v: "方案 → 上线 · 工具链 / 记忆 / 权限 / 审计" },
  { k: "推理基建", v: "Ollama / vLLM / ComfyUI · 私有化部署" },
  { k: "交付闭环", v: "设计 → 开发 → 部署 → 运维 · 一个人闭环" },
  { k: "开源", v: `5 个 DSH 插件 · ${github.total} 个自有仓库` },
  { k: "内容", v: `${feed.total} 篇深度文章 · 每两周一篇` },
];

const STEPS = [
  {
    n: "01",
    t: "对齐",
    b: "先把要解决的问题说清楚，再决定用什么方案。",
    out: ["一页问题定义", "验收标准", "风险清单"],
  },
  {
    n: "02",
    t: "原型",
    b: "做一个能跑的最小版本，先验证最难的那一段。",
    out: ["能跑的最小版本", "关键取舍记录"],
  },
  {
    n: "03",
    t: "构建",
    b: "按验收标准交付，带上测试、文档与回滚路径。",
    out: ["带测试的交付", "回滚脚本", "运维文档"],
  },
  {
    n: "04",
    t: "交接",
    b: "把坑写成规范，让下一个人不必重来一遍。",
    out: ["规范与文档", "一次培训", "干净仓库"],
  },
];

export function About() {
  return (
    <section className="section wrap" id="about">
      <header className="section-head">
        <span className="note note--ink">[04] 关于</span>
        <span className="note">人 · 上海</span>
      </header>

      <div className="about__grid grid-12">
        <div className="about__claim">
          <p className="h2" data-reveal="lines">把复杂技术拆成能验证的小步，再一件一件跑通。</p>
          <p className="lead" style={{ color: "var(--muted)", marginTop: "1.5rem", maxWidth: "30em" }} data-reveal="up">
            喜欢把踩过的坑整理成规范和工具，让后来的人不必重来一遍。
          </p>
        </div>
        <dl className="about__facts">
          {FACTS.map((f) => (
            <div key={f.k}>
              <dt>{f.k}</dt>
              <dd>{f.v}</dd>
            </div>
          ))}
        </dl>
      </div>

      <header className="section-head" style={{ marginTop: "var(--section)" }}>
        <span className="note note--ink">[04] 怎么做事</span>
        <span className="note">四步</span>
      </header>
      <div className="grid-12">
        {STEPS.map((s) => (
          <div className="step" key={s.n} data-reveal="up">
            <span className="step__dot" />
            <div className="step__main">
              <span className="note">{s.n}</span>
              <h3 className="step__title">{s.t}</h3>
              <p className="step__body">{s.b}</p>
            </div>
            <div className="step__out">
              <span className="note">产出</span>
              <ul className="step__outs">
                {s.out.map((o) => (
                  <li key={o}>{o}</li>
                ))}
              </ul>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
