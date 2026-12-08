"use client";

import { CAPS } from "@/data/content";

export function Capabilities() {
  return (
    <section className="section wrap" id="cap">
      <header className="section-head">
        <span className="note note--ink">[03] 能做什么</span>
        <span className="note">四个能力域</span>
      </header>

      <div className="services grid-12">
        {CAPS.map((c, i) => (
          <article className="service grid-12" key={c.ch} data-reveal="up">
            <a href="#contact" className="service__link grid-12" data-fill>
              <span className="service__n">{String(i + 1).padStart(2, "0")}</span>
              <span className="service__ch">{c.ch}</span>
              <span className="service__title">{c.name}</span>
              <p className="service__body">{c.desc}</p>
              <div className="service__tags">
                {c.ev.map((e) => (
                  <span className="tag" key={e}>{e}</span>
                ))}
              </div>
              <span className="service__arrow" aria-hidden="true">→</span>
            </a>
          </article>
        ))}
      </div>
    </section>
  );
}
