"use client";

import feed from "@/data/blog-posts.json";
import { POSTS } from "@/data/content";

// 构建前由 scripts/sync-blog.mjs 写入的快照；取不到时保留已提交的旧快照
const POSTS_NOW = feed.posts.length ? feed.posts : POSTS;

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
        {POSTS_NOW.map((p) => (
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
