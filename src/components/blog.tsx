"use client";

import { POSTS } from "@/data/content";

export function Blog() {
  return (
    <section className="section wrap" id="blog">
      <header className="section-head">
        <span className="note note--ink">[06] 写作</span>
        <a className="note" href="https://blog.for-people.cn/" rel="noopener">
          全部文章 →
        </a>
      </header>
      <div className="blog__list">
        {POSTS.map((p) => (
          <a className="blog__item" key={p.title} data-reveal="up" href={p.href} rel="noopener">
            <span className="blog__date">{p.date}</span>
            <span className="blog__title">{p.title}</span>
            <span className="blog__desc">{p.desc}</span>
          </a>
        ))}
      </div>
    </section>
  );
}
