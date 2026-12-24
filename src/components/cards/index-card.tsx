"use client";

import github from "@/data/projects.json";
import { WORK } from "@/data/content";

// 前三屏已经有的不再重复
const shown = new Set(WORK.flatMap((w) => w.links.map((l) => l.href)));

/** 构建前由 scripts/sync-github.mjs 写入，按最近更新排序 */
export const MORE = github.projects.filter((p) => !shown.has(p.url)).slice(0, 12);
export const REPO_TOTAL = github.total;

export function IndexCard({ selected, onSelect }: { selected: number; onSelect: (i: number) => void }) {
  return (
    <div className="wi">
      <ul>
        {MORE.map((p, i) => (
          <li key={p.name} data-row>
            <a
              href={p.site ?? p.url}
              target="_blank"
              rel="noopener noreferrer"
              data-on={i === selected ? true : undefined}
              onPointerEnter={() => onSelect(i)}
              onFocus={() => onSelect(i)}
            >
              <b>{p.title}</b>
              <span className="wi__desc">{p.desc}</span>
              <span className="wi__meta">{p.language}</span>
              <time className="wi__meta" dateTime={p.pushed}>
                {p.pushed.slice(5).replace("-", ".")}
              </time>
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
