"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from "react";

/** 平台与条目取自 onefeed 仓库的 fixtures */
const PLATFORMS: { label: string; tint: string; items: [title: string, kind: string][] }[] = [
  {
    label: "B 站",
    tint: "#00a1d6",
    items: [
      ["找个文件能有多难？我错怪了文件管理器", "视频"],
      ["什么是黎曼猜想？为什么没有任何人能看懂的证明", "视频"],
      ["英伟达新 MV《N.V.D.A.》震撼首发", "视频"],
    ],
  },
  {
    label: "小红书",
    tint: "#ff2442",
    items: [
      ["公司没 WiFi，干脆自己写个工具！", "图文"],
      ["LazygitGo 开发了一款极速 Git 客户端", "图文"],
      ["不想天天报作息，我让 AI 自己看手表", "图文"],
    ],
  },
  {
    label: "抖音",
    tint: "#1c1b19",
    items: [
      ["在韩国开了 50 年的白切肉", "视频"],
      ["小想想四月日第一次理头发，淡定应付", "视频"],
      ["恭喜百城队伍旗开得胜 #2026CFS", "视频"],
    ],
  },
  {
    label: "掘金",
    tint: "#1e80ff",
    items: [
      ["AI Agent 子智能体协作实战：怎样分工与省 Token", "文章"],
      ["Three.js 医院三维大屏实战", "文章"],
      ["GLM-5.4 实测：看图用 Blender 建凉亭", "文章"],
    ],
  },
  {
    label: "V2EX",
    tint: "#8b8f86",
    items: [
      ["都说前端完了，但是招个人也太难了", "动态"],
      ["有多少人通过 AI 赚到工作以外额外的钱了？", "动态"],
      ["Claude Code 最佳控制面", "动态"],
    ],
  },
  {
    label: "知乎",
    tint: "#0b5bd3",
    items: [
      ["如何成为一个 AI Agent 工程师？", "文章"],
      ["20 个 Agent 同时开工，这个开源项目有点猛！", "文章"],
      ["黎曼猜想数学证明长达 25 万页是什么概念？", "文章"],
    ],
  },
  {
    label: "知乎热榜",
    tint: "#f08c00",
    items: [
      ["AI 短剧《丑狐》爆火，戳中观众的核心原因是什么？", "榜单"],
      ["如何看待 Anthropic 价格跌破发行价？", "榜单"],
    ],
  },
];
const COUNT = PLATFORMS.length;
const VISIBLE = 5;

type Entry = { p: number; title: string; kind: string };

/** 全部：按平台轮着来，像真的信息流一样混在一起 */
const MIXED: Entry[] = [0, 1, 2].flatMap((k) =>
  [0, 3, 1, 5, 4, 2, 6].flatMap((p) => {
    const it = PLATFORMS[p].items[k];
    return it ? [{ p, title: it[0], kind: it[1] }] : [];
  }),
);

export function OneFeedCard({ active }: { active: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [solo, setSolo] = useState<number | null>(null);
  const [tick, setTick] = useState(VISIBLE - 1);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setSize({ w: el.clientWidth, h: el.clientHeight }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    if (!active || solo !== null) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = window.setInterval(() => setTick((n) => n + 1), 2400);
    return () => window.clearInterval(t);
  }, [active, solo]);

  /* 七条线从各自的平台出发，拐进同一条竖线，彼此平行、不交叉 */
  const g = useMemo(() => {
    const { w, h } = size;
    const small = w < 560;
    const gap = Math.max(5, Math.min(11, w * 0.0085));
    const labelX = small ? 74 : w * 0.17;
    const spine = small ? w * 0.36 : w * 0.43;
    const top = h * 0.09;
    const labelY = (i: number) => h * (0.12 + (0.76 * i) / (COUNT - 1));
    const lineX = (i: number) => spine + (COUNT - 1 - i) * gap;
    const turn = top + COUNT * gap + (small ? 14 : 34);
    const paths = PLATFORMS.map((_, i) => {
      const y = labelY(i);
      const ty = top + i * gap;
      const from = spine - (small ? 14 : 34);
      const mid = labelX + (from - labelX) * 0.62;
      return `M${labelX} ${y}C${mid} ${y} ${mid} ${ty} ${from} ${ty}Q${lineX(i)} ${ty} ${lineX(i)} ${turn}L${lineX(i)} ${h}`;
    });
    return { gap, labelY, lineX, turn, paths, textX: spine + COUNT * gap + (small ? 12 : 30) };
  }, [size]);

  const rows: (Entry & { key: string; fresh: boolean })[] =
    solo === null
      ? Array.from({ length: VISIBLE + 1 }, (_, i) => tick - i)
          .filter((n) => n >= 0)
          .map((n) => ({ ...MIXED[n % MIXED.length], key: `a${n}`, fresh: n >= VISIBLE }))
      : PLATFORMS[solo].items.map(([title, kind], i) => ({ p: solo, title, kind, key: `s${solo}-${i}`, fresh: true }));

  return (
    <div className="wf1" ref={ref} data-paused={active ? undefined : true}>
      {size.w > 0 && (
        <>
          <svg className="wf1__lines" width={size.w} height={size.h} aria-hidden="true">
            {g.paths.map((d, i) => (
              <g key={i} data-dim={solo !== null && solo !== i ? true : undefined}>
                <path d={d} stroke={PLATFORMS[i].tint} strokeWidth={g.gap * 0.62} />
                <path
                  className="wf1__flow"
                  d={d}
                  strokeWidth={g.gap * 0.2}
                  style={{ animationDelay: `${-i * 1.3}s` }}
                />
              </g>
            ))}
          </svg>
          {PLATFORMS.map((p, i) => (
            <button
              key={p.label}
              type="button"
              className="wf1__src"
              data-wire
              aria-pressed={solo === i}
              data-dim={solo !== null && solo !== i ? true : undefined}
              data-cursor={solo === i ? "看全部" : "只看它"}
              style={{ top: g.labelY(i) }}
              onClick={() => setSolo(solo === i ? null : i)}
            >
              {p.label}
            </button>
          ))}
          <ol className="wf1__feed" style={{ top: g.turn, "--rows": VISIBLE } as CSSProperties} aria-label="信息流示例">
            {rows.map((r, i) => (
              <li
                key={r.key}
                style={{ "--i": i } as CSSProperties}
                data-in={r.fresh || undefined}
                data-gone={i >= VISIBLE || undefined}
              >
                <i style={{ left: g.lineX(r.p), borderColor: PLATFORMS[r.p].tint }} aria-hidden="true" />
                <div style={{ marginLeft: g.textX }} data-wire>
                  <p>{r.title}</p>
                  <span>
                    {PLATFORMS[r.p].label} · {r.kind}
                  </span>
                </div>
              </li>
            ))}
          </ol>
          <p className="wf1__more" data-dim={solo !== null || undefined}>
            <i aria-hidden="true">+</i>
            <span>
              更多平台<em>装个插件就行</em>
            </span>
          </p>
        </>
      )}
    </div>
  );
}
