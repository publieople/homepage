const LINES = [
  { text: "保留想法。", dim: "↤ 12 列 ↦" },
  { text: "换掉挡在", dim: "font-size: var(--step-4)" },
  { text: "前面的。", dim: "ls −0.05em" },
];

export function Manifesto() {
  return (
    <section className="section wrap manifesto" data-wireframe>
      <header className="section-head">
        <span className="note note--ink">[01] 主张</span>
        <span className="note" data-wf-note>fig. 01 · 线框 → 生产</span>
      </header>

      {LINES.map((l) => (
        <div className="wf-row" key={l.text}>
          <p className="wf-line h1">
            <span className="outline-text" aria-hidden="true">{l.text}</span>
            <span className="wf-solid" data-wf-solid>
              <span className="wf-solid__inner">{l.text}</span>
            </span>
          </p>
          <span className="wf-dim note" data-wf-note aria-hidden="true">{l.dim}</span>
        </div>
      ))}

      <div className="manifesto__body grid-12">
        <p className="lead" data-reveal="up">
          想法是别人的，难的部分归我：把不确定的落地路径一条条验证，把踩过的坑整理成规范和工具，让后来的人不必重来一遍。
        </p>
      </div>
    </section>
  );
}
