"use client";

export function Cta() {
  return (
    <section className="section wrap cta">
      <header className="section-head">
        <span className="note note--ink">[07] 下一步</span>
        <span className="note">30 分钟</span>
      </header>
      <p className="h2 cta__title" data-reveal="lines">告诉我你想做什么。</p>
      <div className="cta__actions" data-reveal="up">
        <a href="mailto:z2631792752@gmail.com" className="btn">
          把难题发给我 <span className="arrow">→</span>
        </a>
        <a href="#work" className="btn btn--ghost">先看作品</a>
      </div>
    </section>
  );
}
