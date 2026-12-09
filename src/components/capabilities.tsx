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
        {CAPS.map((c, i) => {
          /* 博客走本站的遮罩同标签跳转（和页头页脚一致），其余外链新标签打开 */
          const ext = !!c.href;
          const blog = ext && c.href!.includes("blog.for-people.cn");
          return (
            <article className="service grid-12" key={c.ch} data-reveal="up">
              <a
                href={c.href ?? "#contact"}
                className="service__link grid-12"
                data-fill
                {...(ext && !blog ? { target: "_blank", rel: "noopener noreferrer" } : {})}
              >
                <span className="service__n">{String(i + 1).padStart(2, "0")}</span>
                <span className="service__ch">{c.ch}</span>
                <span className="service__title">{c.name}</span>
                <p className="service__body">{c.desc}</p>
                <div className="service__tags">
                  {c.ev.map((e) => (
                    <span className="tag" key={e}>{e}</span>
                  ))}
                </div>
                <span className="service__arrow" aria-hidden="true">{ext ? "↗" : "→"}</span>
              </a>
            </article>
          );
        })}
      </div>
    </section>
  );
}
