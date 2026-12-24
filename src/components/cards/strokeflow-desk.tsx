import { memo, type CSSProperties } from "react";
import type { Act } from "./gesture";

/** 卡片里那台小电脑：手势画完，真的在这里执行 */
type Win = { tabs: { id: number; name: string }[]; tab: number; mode: "normal" | "max" | "min"; lines: number };
export type Desk = {
  at: number;
  wins: Win[];
  panel: "start" | "tasks" | "view" | "control" | "taskmgr" | "volume" | null;
  /** 每执行一次加一，用来重播窗口上的反馈 */
  n: number;
  last: Act | null;
};

const win = (id: number, ...names: string[]): Win => ({
  tabs: names.map((name, i) => ({ id: id + i, name })),
  tab: 0,
  mode: "normal",
  lines: 3,
});

export const DESK: Desk = {
  at: 0,
  wins: [win(1, "演示页面 1", "演示页面 2"), win(11, "演示页面 3", "演示页面 4"), win(21, "演示页面 5", "演示页面 6")],
  panel: null,
  n: 0,
  last: null,
};

export function runAct(desk: Desk, act: Act): Desk {
  const next: Desk = { ...desk, n: desk.n + 1, last: act, panel: null };
  const step = act === "desk+" ? 1 : act === "desk-" ? -1 : 0;
  if (step) return { ...next, at: (desk.at + step + desk.wins.length) % desk.wins.length };
  if (act === "start" || act === "tasks" || act === "view" || act === "control" || act === "taskmgr" || act === "volume") {
    return { ...next, panel: act };
  }

  const w = desk.wins[desk.at];
  const set = (patch: Partial<Win>): Desk => ({
    ...next,
    wins: desk.wins.map((x, i) => (i === desk.at ? { ...x, mode: x.mode === "min" ? "normal" : x.mode, ...patch } : x)),
  });
  switch (act) {
    case "tab+":
    case "tab-":
      return set({ tab: (w.tab + (act === "tab+" ? 1 : -1) + w.tabs.length) % w.tabs.length });
    case "newtab": {
      const tabs = [...w.tabs.slice(-3), { id: 100 + next.n, name: "新页面" }];
      return set({ tabs, tab: tabs.length - 1 });
    }
    case "close": {
      const tabs = w.tabs.filter((_, i) => i !== w.tab);
      return tabs.length ? set({ tabs, tab: Math.max(0, w.tab - 1) }) : set({ mode: "min" });
    }
    case "max":
      return set({ mode: w.mode === "max" ? "normal" : "max" });
    case "min":
      return set({ mode: "min" });
    case "paste":
      return set({ lines: w.lines >= 6 ? 3 : w.lines + 1 });
    default:
      return set({});
  }
}

const WIDTHS = [92, 78, 86, 64, 90, 72];

export const Desktop = memo(function Desktop({ desk }: { desk: Desk }) {
  return (
    <div className="wd">
      <div className="wd__strip" style={{ "--at": desk.at } as CSSProperties}>
        {desk.wins.map((w, i) => (
          <div className="wd__desk" key={i}>
            <div className="wd__win" data-mode={w.mode} data-wire={i === 0 ? "窗口" : undefined}>
              <div className="wd__tabs">
                {w.tabs.map((t, k) => (
                  <span key={t.id} data-on={k === w.tab || undefined}>
                    {t.name}
                  </span>
                ))}
              </div>
              <div className="wd__page" key={i === desk.at ? `${desk.n}` : "still"} data-act={i === desk.at ? desk.last ?? undefined : undefined}>
                <b key={w.tabs[w.tab].id}>{w.tabs[w.tab].name}</b>
                {WIDTHS.slice(0, w.lines).map((v, k) => (
                  <i key={k} style={{ width: `${v}%` }} />
                ))}
              </div>
            </div>
          </div>
        ))}
      </div>

      {desk.panel && (
        <div className="wd__panel" data-panel={desk.panel} key={desk.n}>
          {desk.panel === "start" && Array.from({ length: 9 }, (_, i) => <i key={i} />)}
          {(desk.panel === "tasks" || desk.panel === "view") &&
            desk.wins.map((w, i) => (
              <span key={i} data-on={i === desk.at || undefined}>
                {w.tabs[w.tab].name}
              </span>
            ))}
          {desk.panel === "control" && ["系统", "网络", "声音", "外观"].map((t) => <span key={t}>{t}</span>)}
          {desk.panel === "taskmgr" &&
            [38, 64, 22, 80, 46, 58, 30].map((v, i) => <i key={i} style={{ height: `${v}%`, animationDelay: `${i * 40}ms` }} />)}
          {desk.panel === "volume" && <span>已静音</span>}
        </div>
      )}

      <div className="wd__bar">
        <svg viewBox="0 0 12 12" aria-hidden="true">
          <circle cx="2" cy="2" r="1.35" />
          <circle cx="6" cy="2" r="1.35" />
          <circle cx="10" cy="2" r="1.35" />
          <circle cx="2" cy="6" r="1.35" />
          <circle cx="6" cy="6" r="1.35" />
          <circle cx="10" cy="6" r="1.35" />
          <circle cx="2" cy="10" r="1.35" />
          <circle cx="6" cy="10" r="1.35" />
          <circle cx="10" cy="10" r="1.35" />
        </svg>
        {desk.wins.map((_, i) => (
          <i key={i} data-on={i === desk.at || undefined} />
        ))}
      </div>
    </div>
  );
});
