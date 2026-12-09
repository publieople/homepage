"use client";

import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent } from "react";

export type ArtSpec = {
  label: string;
  title: string;
  /** 画面原型：每条作品画自己的界面或形态 */
  variant: "museum" | "onefeed" | "dsh";
};

type Shape =
  | { t: "line"; x1: number; y1: number; x2: number; y2: number; c?: string; dr?: boolean }
  | { t: "rect"; x: number; y: number; w: number; h: number; rx?: number; c?: string; dr?: boolean }
  | { t: "circle"; cx: number; cy: number; r: number; c?: string; dr?: boolean }
  | { t: "ellipse"; cx: number; cy: number; rx: number; ry: number; c?: string; dr?: boolean }
  | { t: "tx"; x: number; y: number; s: string; c?: string; a?: "middle" | "end"; fs?: number; dr?: boolean }

/** 成品层：真实设计，独立于蓝图线框 */
type Live =
  | { t: "r"; x: number; y: number; w: number; h: number; rx?: number; f?: string; s?: string; sw?: number; op?: number }
  | { t: "t"; x: number; y: number; v: string; f: string; fs: number; fw?: number; a?: "middle" | "end"; ff?: "s" | "m" | "d"; ls?: number; op?: number }
  | { t: "l"; x1: number; y1: number; x2: number; y2: number; s: string; sw?: number; d?: string; op?: number; cap?: "round" | "butt" | "square" }
  | { t: "c"; cx: number; cy: number; r: number; f?: string; s?: string; sw?: number; op?: number }
  | { t: "p"; d: string; f?: string; s?: string; sw?: number; dash?: string; op?: number; cap?: "round" | "butt" | "square"; join?: "round" | "miter" | "bevel" }
  | { t: "g"; children: Live[]; tr?: string };

/** 成品层渐变 */
type Grad = { id: string; x2?: string; y2?: string; stops: [string, string][] };

/** 画面 = 测绘层(plot) + 施工层(build) + 成品层(live) + 成品逐态(focus) */
type Scene = {
  plot: Shape[];
  build: Shape[];
  live: Live[];
  focus: Live[][];
  grad?: Grad[];
  /** 成品层自己的前景色：计数与进度条按各项目配色走 */
  fg: string;
  railBg: string;
  railFg: string;
};

/* ── 蓝图构件助手 ── */
const seg = (x1: number, y1: number, x2: number, y2: number, c = "wire"): Shape => ({
  t: "line", x1, y1, x2, y2, c, dr: c === "wire",
});
const box = (x: number, y: number, w: number, h: number, rx = 0, c = "wire"): Shape => ({
  t: "rect", x, y, w, h, rx, c, dr: c === "wire",
});
/** 面板底板：蓝图层是极淡描边（跟着笔锋走），成品层填成实色 */
const plate = (x: number, y: number, w: number, h: number, rx = 0): Shape => ({
  t: "rect", x, y, w, h, rx, c: "plate", dr: true,
});
/** 缩略图占位 */
const thumb = (x: number, y: number, w: number, h: number, rx = 0): Shape => ({
  t: "rect", x, y, w, h, rx, c: "thumb",
});
/** 虚线占位 */
const dash = (x: number, y: number, w: number, h: number, rx = 0): Shape => ({
  t: "rect", x, y, w, h, rx, c: "dash",
});
const disc = (cx: number, cy: number, r: number, c = "wire"): Shape => ({
  t: "circle", cx, cy, r, c, dr: c === "wire",
});
/** 灰色占位条 */
const bar = (x: number, y: number, w: number, h = 6): Shape => ({
  t: "rect", x, y, w, h, rx: Math.min(3, h / 2), c: "bar",
});
/** 小字标注 */
const lbl = (x: number, y: number, s: string, c = "lbl lbl--sm", a?: "middle" | "end"): Shape => ({
  t: "tx", x, y, s, c, a,
});
/** 描边字：只有轮廓，上线层转实心 */
const out = (x: number, y: number, s: string, fs: number, a?: "middle" | "end"): Shape => ({
  t: "tx", x, y, s, c: "out", fs, a,
});

const ellipseD = (cx: number, cy: number, rx: number, ry: number) =>
  `M${cx - rx} ${cy}A${rx} ${ry} 0 1 0 ${cx + rx} ${cy}A${rx} ${ry} 0 1 0 ${cx - rx} ${cy}`;

/* ── 成品层构件助手 ── */
const lr = (x: number, y: number, w: number, h: number, rx = 0, f?: string, s?: string, sw?: number, op?: number): Live => ({
  t: "r", x, y, w, h, rx, f, s, sw, op,
});
const lt = (x: number, y: number, v: string, f: string, fs: number, fw = 400, a?: "middle" | "end", ff: "s" | "m" | "d" = "s", ls = 0, op?: number): Live => ({
  t: "t", x, y, v, f, fs, fw, a, ff, ls, op,
});
const ll = (x1: number, y1: number, x2: number, y2: number, s: string, sw = 1, d?: string, op?: number): Live => ({
  t: "l", x1, y1, x2, y2, s, sw, d, op,
});
const lc = (cx: number, cy: number, r: number, f?: string, s?: string, sw?: number, op?: number): Live => ({
  t: "c", cx, cy, r, f, s, sw, op,
});
const lp = (d: string, f?: string, s?: string, sw?: number, op?: number, cap?: "round" | "butt" | "square", join?: "round" | "miter" | "bevel"): Live => ({
  t: "p", d, f, s, sw, op, cap, join,
});
/* ── 01 前端设计博物馆：蓝图 ── */
const museum = (): Scene => ({
  plot: [
    seg(420, 100, 420, 460, "guide"),
    seg(40, 344, 760, 344, "guide"),
    lbl(40, 244, "检索即进入展厅", "lbl lbl--sm lbl--a"),
    lbl(596, 222, "参数可调", "lbl lbl--sm lbl--a", "end"),
  ],
  build: [
    plate(40, 40, 720, 40, 4),
    disc(64, 60, 9),
    box(82, 52, 16, 16, 3),
    out(112, 66, "博物馆", 14),
    bar(264, 57, 40), bar(320, 57, 40), bar(376, 57, 40), bar(432, 57, 40),
    plate(540, 48, 120, 24, 12),
    disc(556, 60, 4),
    seg(566, 60, 600, 60, "guide"),
    box(684, 48, 60, 24, 12, "acc-fill"),
    lbl(40, 122, "SPECIMEN / 2026", "lbl lbl--sm lbl--a"),
    out(40, 164, "先给效果起个名字", 26),
    out(40, 198, "再让 AI 实现它。", 26),
    bar(40, 214, 200), bar(40, 228, 140),
    plate(40, 256, 340, 44, 22),
    disc(66, 278, 6),
    seg(80, 278, 130, 278, "guide"),
    plate(440, 110, 320, 178, 8),
    disc(500, 176, 30),
    bar(548, 150, 180, 8), bar(548, 168, 124, 8), bar(548, 186, 156, 8),
    seg(462, 236, 738, 236),
    disc(620, 236, 7, "acc-line"),
    seg(620, 226, 620, 246, "guide"),
    box(462, 254, 20, 20, 3), box(490, 254, 20, 20, 3),
    box(518, 254, 20, 20, 3), box(546, 254, 20, 20, 3),
    lbl(40, 336, "展厅 · 五类", "lbl lbl--sm"),
    ...[0, 1, 2, 3, 4].flatMap((i): Shape[] => {
      const x = 40 + i * 144;
      return [plate(x, 352, 128, 88, 6), thumb(x + 12, 364, 104, 44, 4), bar(x + 12, 420, 84), bar(x + 12, 434, 56)];
    }),
  ],
  live: museumLive(),
  fg: DM.fade,
  railBg: DM.line,
  railFg: DM.accent,
  focus: [
    [lr(40, 256, 340, 44, 22, "none", "#c23b22", 1.6)],
    [lr(440, 110, 320, 178, 12, "none", "#c23b22", 1.6)],
    [lr(40, 352, 720, 88, 12, "none", "#c23b22", 1.6)],
  ],
});

/* ── 02 OneFeed：蓝图 ── */
const onefeed = (): Scene => ({
  plot: [
    seg(212, 96, 212, 460, "guide"),
    seg(220, 140, 760, 140, "guide"),
    lbl(760, 150, "七平台聚合", "lbl lbl--sm lbl--a", "end"),
    lbl(56, 282, "Agent 追问", "lbl lbl--sm lbl--a"),
  ],
  build: [
    plate(40, 40, 720, 40, 4),
    box(56, 50, 20, 20, 4),
    box(62, 56, 8, 8, 1, "acc-fill"),
    out(90, 66, "OneFeed", 15),
    bar(250, 57, 40), bar(306, 57, 40), bar(362, 57, 40),
    seg(250, 72, 290, 72, "acc-line"),
    plate(560, 48, 110, 24, 12),
    disc(576, 60, 4),
    plate(684, 50, 60, 20, 10),
    lbl(690, 64, "1902 条"),
    plate(40, 96, 160, 364, 8),
    box(56, 112, 128, 28, 14, "acc-fill"),
    lbl(80, 131, "新对话", "lbl lbl--sm lbl--ink"),
    plate(56, 152, 128, 22, 11),
    lbl(56, 194, "会话历史"),
    bar(56, 206, 112), bar(56, 220, 92), bar(56, 234, 120), bar(56, 248, 80), bar(56, 262, 104),
    plate(56, 288, 128, 80, 6),
    lbl(68, 310, "Agent 工作台"),
    bar(68, 322, 96), bar(68, 338, 64),
    disc(68, 412, 12),
    bar(88, 406, 64), bar(88, 420, 44),
    ...[0, 1, 2, 3, 4, 5].flatMap((i): Shape[] => [
      box(220 + i * 62, 112, 54, 18, 9),
      disc(230 + i * 62, 121, 3, "acc-fill"),
    ]),
    plate(592, 112, 54, 18, 9),
    ...[0, 1].flatMap((r): Shape[] =>
      [0, 1, 2].flatMap((c): Shape[] => {
        const x = 220 + c * 180;
        const y = 148 + r * 140;
        return [
          plate(x, y, 168, 132, 6),
          thumb(x + 12, y + 12, 144, 68, 4),
          bar(x + 12, y + 90, 116, 8),
          bar(x + 12, y + 104, 76),
          disc(x + 20, y + 120, 5),
          seg(x + 32, y + 120, x + 76, y + 120, "guide"),
        ];
      }),
    ),
    ...[0, 1, 2].map((c): Shape => dash(220 + c * 180, 428, 168, 24, 6)),
  ],
  live: [],
  grad: [
    { id: "of-cover", x2: "0.4", y2: "1", stops: [["0", "#ded4c0"], ["0.6", "#c8bda6"], ["1", "#ada08a"]] },
    { id: "of-fade", x2: "1", y2: "1", stops: [["0", "#ffffffcc"], ["0.55", "#ffffff5c"], ["1", "#ffffff00"]] },
  ],
  fg: OF.fade,
  railBg: OF.line,
  railFg: OF.accent,
  focus: [
    [lr(38, 106, OF_RAIL_W + 4, 32, 16, "none", "#b45309", 1.6)],
    [lr(38, 142, 724, 38, 12, "none", "#b45309", 1.6)],
    [lr(38, 402, 724, 48, 14, "none", "#b45309", 1.6)],
  ],
});

/* ── 03 DSH 插件生态：核心在左、五个插件在右，正交连线只走卡片之外 ── */
const DSH_CORE = { x: 40, y: 215, w: 180, h: 80 };
const DSH_CARD = { x: 290, w: 470, h: 58, y: 98, gap: 6 };
const DSH_BUS_X = 258;
const dshCardY = (i: number) => DSH_CARD.y + i * (DSH_CARD.h + DSH_CARD.gap);
const dshCY = (i: number) => dshCardY(i) + DSH_CARD.h / 2;
const dsh = (): Scene => ({
  plot: [
    seg(DSH_CORE.x + DSH_CORE.w, 255, DSH_BUS_X, 255, "guide"),
    seg(DSH_BUS_X, dshCY(0), DSH_BUS_X, dshCY(4), "guide"),
    ...[0, 1, 2, 3, 4].map((i): Shape => seg(DSH_BUS_X, dshCY(i), DSH_CARD.x, dshCY(i), "guide")),
    lbl(40, 326, "manifest 声明", "lbl lbl--sm lbl--a"),
    lbl(40, 344, "五个插件节点", "lbl lbl--sm lbl--a"),
  ],
  build: [
    plate(DSH_CORE.x, DSH_CORE.y, DSH_CORE.w, DSH_CORE.h, 8),
    disc(DSH_CORE.x + 28, DSH_CORE.y + 29, 10),
    out(DSH_CORE.x + 48, DSH_CORE.y + 36, "DSH", 20),
    bar(DSH_CORE.x + 18, DSH_CORE.y + 54, 96), bar(DSH_CORE.x + 18, DSH_CORE.y + 66, 64),
    ...[0, 1, 2, 3, 4].flatMap((i): Shape[] => {
      const y = dshCardY(i);
      return [
        plate(DSH_CARD.x, y, DSH_CARD.w, DSH_CARD.h, 8),
        disc(DSH_CARD.x + 16, y + 18, 4, "acc-fill"),
        bar(DSH_CARD.x + 28, y + 15, 150, 6),
        bar(DSH_CARD.x + 16, y + 32, 260),
        bar(DSH_CARD.x + 16, y + 44, 180),
      ];
    }),
    plate(40, 420, 720, 42, 10),
    bar(56, 438, 300),
  ],
  live: dshLive(),
  fg: DSHP.fade,
  railBg: DSHP.line,
  railFg: DSHP.accent,
  focus: DSH_PLUGINS.map((_, i): Live[] => [
    lr(DSH_CARD.x - 1.5, dshCardY(i) - 1.5, DSH_CARD.w + 3, DSH_CARD.h + 3, 11.5, "none", "#4c8dff", 1.6),
    ll(DSH_BUS_X, dshCY(i), DSH_CARD.x, dshCY(i), "#4c8dff", 1.6),
  ]),
});

/* ══════════ 成品层：真实设计 ══════════ */

/* 01 前端设计博物馆：按线上站 design-museum 的真实令牌与文案 */
const DM = {
  bg: "#f2f0e9", card: "#fffdf9", surface: "#f8f6f1", ink: "#101018",
  ink2: "#3b3a36", muted: "#6b6960", fade: "#b5ad9c", line: "#d9d3c6",
  accent: "#c23b22", accentInk: "#fffdf9",
};
const DM_HALLS: [string, string, string, string][] = [
  ["动效与节奏", "Motion", "9 件", "#2f4b8f"],
  ["交互反馈", "Interaction", "9 件", "#2c6a4c"],
  ["布局与结构", "Layout", "8 件", "#8a5a1c"],
  ["视觉质感", "Visual", "9 件", "#8a2f6b"],
  ["排版与文字", "Typography", "9 件", "#1f6a78"],
];
const museumLive = (): Live[] => [
  lr(0, 0, 800, 500, 0, DM.bg),
  // 站点头：favicon.svg 的四格标记 + 站名
  lr(40, 48, 8, 8, 2, "#f7f6f3"),
  lr(53, 48, 8, 8, 2, "#c9382a"),
  lr(40, 61, 8, 8, 2, "#f7f6f3", undefined, undefined, 0.45),
  lr(53, 61, 8, 8, 2, "#f7f6f3", undefined, undefined, 0.45),
  lt(72, 64, "前端设计博物馆", DM.ink, 13, 600),
  lt(174, 64, "DESIGN MUSEUM", DM.fade, 8.5, 400, undefined, "m", 1.4),
  lt(400, 64, "词条库", DM.muted, 10.5),
  lt(446, 64, "反查", DM.muted, 10.5),
  lt(492, 64, "俗称总表", DM.muted, 10.5),
  lt(566, 64, "感觉导航", DM.muted, 10.5),
  lt(628, 64, "速查表", DM.muted, 10.5),
  lr(684, 50, 72, 22, 11, "none", DM.line),
  lt(697, 64, "搜索 ⌘K", DM.fade, 9, 400, undefined, "m"),
  lc(766, 61, 6, "none", DM.fade, 1.4),
  ll(40, 80, 760, 80, DM.line, 1),
  // 首屏
  lt(40, 106, "索引档案 · FRONTEND DESIGN MUSEUM · 44 件标本", DM.accent, 8.5, 500, undefined, "m", 1.2),
  lt(40, 150, "先给效果起个名字，", DM.ink, 25, 600),
  lt(40, 186, "再让 AI 实现它。", DM.ink, 25, 600),
  lt(40, 210, "用 AI 做网页时最卡的一步，往往不是不会做，而是不知道那个效果叫什么。", DM.muted, 10),
  lt(40, 223, "这里把常见效果都做成活的标本：看到、摸到、把参数调到满意，", DM.muted, 10),
  lt(40, 236, "然后复制成一句 AI 听得懂的需求。", DM.muted, 10),
  lr(40, 256, 340, 44, 22, DM.card, DM.line),
  lc(66, 278, 6, "none", DM.fade, 1.6),
  lt(84, 281, "支持拼音与首字母：maoboli / mbl", DM.fade, 9, 400, undefined, "m"),
  lt(40, 314, "按 / 聚焦 · ↑↓ 选择 · Enter 打开 · Esc 清空", DM.fade, 8.5, 400, undefined, "m"),
  // 活的演示台
  lr(440, 110, 320, 178, 12, DM.card, DM.line),
  lt(456, 128, "V-01 · 现在上演", DM.accent, 8.5, 500, undefined, "m"),
  lt(744, 128, "自动轮播，悬停即暂停", DM.fade, 8.5, 400, "end", "m"),
  lr(454, 136, 292, 94, 8, "#e9e4d7"),
  lc(516, 182, 30, "#c23b2233"),
  lr(468, 150, 148, 66, 8, "#ffffff9e", "#ffffff", 1),
  lr(482, 164, 88, 8, 4, "#b9b39f"),
  lr(482, 180, 120, 8, 4, "#b9b39f"),
  lr(482, 196, 64, 8, 4, "#b9b39f"),
  ll(454, 244, 746, 244, DM.line, 1),
  lc(620, 244, 5, DM.accent),
  lr(454, 254, 74, 22, 11, DM.ink),
  lt(468, 269, "打开词条", DM.accentInk, 9, 500),
  lr(536, 254, 74, 22, 11, "none", DM.line),
  lt(550, 269, "暂停轮播", DM.muted, 9),
  lt(744, 269, "01 / 03", DM.fade, 8.5, 400, "end", "m"),
  // 五个展厅
  ...DM_HALLS.flatMap(([name, en, n, color], i): Live[] => {
    const x = 40 + i * 144;
    return [
      lr(x, 352, 128, 88, 12, DM.surface, DM.line),
      lr(x + 12, 364, 10, 10, 2, color),
      lt(x + 12, 392, name, DM.ink, 11, 600),
      lt(x + 12, 406, en + " · " + n, DM.fade, 8, 400, undefined, "m"),
    ];
  }),
  lt(40, 464, "44 件标本 · 5 个展厅 · 279 条俗称 · 18 个受控标签", DM.muted, 9, 400, undefined, "m"),
  lt(760, 464, "浏览全部 44 件 →", DM.accent, 10, 500, "end"),
];

/* ── 02 OneFeed：真实界面（条目取自仓库 fixtures，计数取自线上界面） ── */
const OF = {
  bg: "#fdfbf7", card: "#fffefb", wash: "#f4efe4", ink: "#1a1a1a",
  muted: "#57534b", fade: "#8b8578", line: "#e6e0d4", solid: "#1c1c1c",
  solidFg: "#ffffff", accent: "#b45309",
};
/** 真实条目的类型标签 */
const OF_KIND: Record<string, string> = {
  video: "视频", images: "图文", article: "文章", short: "动态", list: "榜单",
};
type OFItem = {
  /** 所属平台 id */
  p: string;
  /** 标题 */
  t: string;
  /** 类型 */
  k: string;
  /** 相对时间（没发布时间就没有这一栏） */
  w?: string;
  /** 点赞 */
  l?: number;
  /** 时长 */
  d?: string;
  /** 摘要 / 动态正文 / 榜单文案 */
  x?: string;
  /** 榜单名次 */
  r?: string;
};
type OFPlat = {
  id: string;
  label: string;
  count: number;
  /** 平台色 */
  tint: string;
  /** 来源站点 */
  host: string;
  items: OFItem[];
};

const OF_PLATS: OFPlat[] = [
  {
    id: "all", label: "全部", count: 589, tint: "", host: "",
    items: [
      { p: "bilibili", t: "英伟达新MV《N.V.D.A.》震撼首发", k: "video", w: "1 天前", l: 49461, d: "3:48" },
      { p: "zhihu", t: "黎曼猜想数学证明长达 25 万页是什么概念？人类还有可能完整读懂吗？", k: "article", w: "3 天前", l: 153, x: "先别管人类能不能读懂了，B站的博士后老哥，1天的时间，从震惊，到绝望，到开始回顾人生了。" },
      { p: "zhihu-hot", t: "如何看待 Anthropic 价格跌破发行价？", k: "list", r: "12", x: "当地时间 11 月 24 日，Anthropic 盘前价格跌破发行价，报 82.303 美元 / 股，盘前跌超 6%。" },
    ],
  },
  {
    id: "bilibili", label: "B 站", count: 120, tint: "#00A1D6", host: "bilibili.com",
    items: [
      { p: "bilibili", t: "找个文件能有多难？我错怪了文件管理器", k: "video", w: "15 小时前", l: 1520, d: "5:20" },
      { p: "bilibili", t: "微软和安卓的新安全机制，正在逼死折腾党与个人开发者", k: "video", w: "18 小时前", l: 737, d: "6:36", x: "以后装第三方软件难了" },
      { p: "bilibili", t: "【闪客】什么是黎曼猜想？为什么没有任何人能看懂的证明", k: "video", w: "1 天前", l: 872, d: "14:28" },
    ],
  },
  {
    id: "xiaohongshu", label: "小红书", count: 86, tint: "#FF2442", host: "xiaohongshu.com",
    items: [
      { p: "xiaohongshu", t: "公司没 WiFi，干脆自己写个工具！", k: "images", l: 27 },
      { p: "xiaohongshu", t: "LazygitGo 开发了一款极速Git客户端", k: "images", l: 8 },
      { p: "xiaohongshu", t: "不想天天报作息，我让AI自己看手表", k: "images", l: 55 },
    ],
  },
  {
    id: "douyin", label: "抖音", count: 110, tint: "#FE2C55", host: "douyin.com",
    items: [
      { p: "douyin", t: "淡定宝宝——小想想四月日第一次理头发，淡定应付！！！", k: "video", w: "13 小时前", l: 21, d: "1:34", x: "#人类幼崽 #人类幼崽成长记 #萌娃日常记录 #宝宝成长记" },
      { p: "douyin", t: "中国队加油！恭喜百城队伍旗开得胜 #2026CFS", k: "video", w: "14 小时前", l: 11, d: "0:42", x: "#2026CFS世界总决赛 #龙腾新阵枪定江城 #CFS2026电竞嘉年华" },
      { p: "douyin", t: "韩国美食推荐 今天点一家在韩国开了50年的白切肉～", k: "video", w: "16 小时前", l: 9315, d: "2:46", x: "#抖音美食推荐官 #韩国美食 #今天吃什么 #一起吃饭吧" },
    ],
  },
  {
    id: "juejin", label: "掘金", count: 23, tint: "#1E80FF", host: "juejin.cn",
    items: [
      { p: "juejin", t: "刚刚，GLM-5.4 正式发布，实测来了：看图用 Blender 建凉亭", k: "article", w: "1 天前", l: 12, x: "等了好久好久，GLM-5.4 这波真的来了！翻了下更新记录，GLM-5.3 是 8 月 19 日上线的，算下来已经三个多月了。" },
      { p: "juejin", t: "AI Agent 子智能体协作实战：怎样用好 Subagent 分工与省 Token", k: "article", w: "10 天前", l: 0, x: "从主从团队分工视角讲透什么是子 Agent、哪些任务适合拆给子 Agent，三层配置与四类角色分工，以及跨厂商 CLI 调用实战。" },
      { p: "juejin", t: "Three.js 医院三维大屏实战：Codex + Blender MCP + React", k: "article", w: "28 天前", l: 46, x: "800 行代码、18 万面模型，我用 Codex 做完一个能进楼层的医院三维大屏。聊聊 AI 写前端的边界：哪些活全交出去，哪些一条都不能交。" },
    ],
  },
  {
    id: "v2ex", label: "V2EX", count: 50, tint: "#778087", host: "v2ex.com",
    items: [
      { p: "v2ex", t: "都说前端完了，但是招个人也太难了", k: "short", w: "2 小时前", x: "按理说现在这环境人好招了，但是一周能看的也没几个简历，是因为年底了吗？最近更少了。西安，3 年以上，vue 技术栈，有思路想法，有责任心，自研项目。" },
      { p: "v2ex", t: "Claude Code 最佳控制面", k: "short", w: "21 小时前", x: "我们在短时间内获得了 5k 用户，它比目前任何第三方 UI 都更加流畅丝滑，每一个 token 输出都做了精致的 UI 适配，体积仅 20MB 左右。" },
      { p: "v2ex", t: "有多少人通过 AI 赚到工作以外额外的钱了？", k: "short", w: "21 小时前", x: "大家每天都在讨论 AI 这样用那样用，很好奇各位大佬，有多少人用 AI 赚到自己工作以外其他的钱了，还是只是用来给老板来降本增效的呀。" },
    ],
  },
  {
    id: "zhihu", label: "知乎", count: 56, tint: "#0084FF", host: "zhihu.com",
    items: [
      { p: "zhihu", t: "刚刚，阿里版 Codex 上线了匿名模型 HungerG，无限 Token！", k: "article", w: "18 小时前", l: 16, x: "我去，有点猛啊，兄弟们。昨晚 12 点，Qoder 放出了一个匿名模型 HungerG，个人用户只要打开 Qoder CN，选上就能免费用，不需要开会员！" },
      { p: "zhihu", t: "如何成为一个AI Agent 工程师？", k: "article", w: "18 小时前", l: 3, x: "如果只是给单一业务写一个垂直 Agent 应用，其实根本不需要复杂的架构。几百行代码把鉴权、Prompt 拼接、大模型流式调用和工具函数塞进同一个 Web 服务里，最快半天就能跑起来。" },
      { p: "zhihu", t: "20 个 Agent 同时开工，这个开源项目有点猛！", k: "article", w: "1 天前", l: 9, x: "App 做出来了，测试也挺让人头疼，自己手机上没问题，换一台可能就有问题。上线前来回测了好几轮，每个页面都点过了。" },
    ],
  },
  {
    id: "zhihu-hot", label: "知乎热榜", count: 144, tint: "#0084FF", host: "zhihu.com",
    items: [
      { p: "zhihu-hot", t: "AI 短剧《丑狐》爆火后引发大量讨论，它能戳中观众的核心原因是什么？", k: "list", r: "07", x: "继《持械入宋》之后，又一部 AI 短剧《丑狐》爆火出圈。该剧改编自《聊斋志异》，共 8 集，总时长不到 50 分钟，由创作者一人完成全流程。" },
      { p: "zhihu-hot", t: "如何看待黑客放出《GTA 6》Xbox 版核心文件后，民间靠 AI 不到 24 小时就搬上 PC？", k: "list", r: "11", x: "11 月 23 日晚，黑客组织 CyberLeek 放出了泄露版 Xbox《GTA 6》的主可执行文件。随后民间开源社区借助 AI 工具展开高强度逆向。" },
      { p: "zhihu-hot", t: "如何看待 Anthropic 价格跌破发行价？", k: "list", r: "12", x: "当地时间 11 月 24 日，Anthropic 盘前价格跌破发行价，报 82.303 美元 / 股，盘前跌超 6%。" },
    ],
  },
];
const OF_BY_ID: Record<string, OFPlat> = {};
for (const p of OF_PLATS) OF_BY_ID[p.id] = p;
/** 胶囊宽度：左边距 + 平台点 + 文字 + 计数 + 右边距 */
const ofChipW = (p: OFPlat) => {
  const lw = [...p.label].reduce((n, c) => n + (c.charCodeAt(0) > 255 ? 9.6 : 5.6), 0);
  return Math.round(12 + (p.tint ? 13 : 0) + lw + 6 + String(p.count).length * 5.2 + 10);
};
const OF_CHIP_X: number[] = [];
{
  let acc = 46;
  for (const p of OF_PLATS) {
    OF_CHIP_X.push(acc);
    acc += ofChipW(p) + 4;
  }
}
const OF_RAIL_W = OF_CHIP_X[OF_CHIP_X.length - 1] + ofChipW(OF_PLATS[OF_PLATS.length - 1]) + 6 - 40;

/** SVG 没有自动换行：按字宽把一段文字切成若干行，超出用省略号收尾 */
const ofWrap = (s: string, max: number, fs: number, maxLines = 2): string[] => {
  const cw = (c: string) => (c.charCodeAt(0) > 255 ? fs : fs * 0.56);
  const w = (t: string) => [...t].reduce((n, c) => n + cw(c), 0);
  const isLatin = (c: string) => /[A-Za-z0-9._#+-]/.test(c);
  const isClose = (c: string) => /[，。、；：！？,.;:!?）】》」』]/.test(c);
  const lines: string[] = [];
  let rest = s;
  while (lines.length < maxLines && rest) {
    let acc = "";
    let i = 0;
    for (; i < rest.length; i++) {
      const ch = rest[i];
      if (w(acc + ch) <= max) {
        acc += ch;
        continue;
      }
      // 收尾标点不落行首：跟上上一行
      if (isClose(ch)) {
        acc += ch;
        i++;
      } else if (isLatin(ch) && acc && isLatin(acc[acc.length - 1])) {
        // 拉丁词不拆开：整个词挪到下一行
        let k = acc.length - 1;
        while (k > 0 && isLatin(acc[k])) k--;
        if (k > 0) acc = acc.slice(0, k);
      }
      break;
    }
    if (!acc) break;
    lines.push(acc);
    rest = rest.slice(acc.length);
  }
  if (rest) {
    const last = lines[lines.length - 1] ?? "";
    let cut = "";
    for (const ch of last) {
      if (w(cut + ch) > max - fs) break;
      cut += ch;
    }
    lines[lines.length - 1] = cut + "…";
  }
  return lines;
};

/** 一张卡：徽章 + 类型 + 时间 → 媒体位 → 标题 → 摘要 → 来源与点赞 */
const ofCard = (x: number, it: OFItem): Live[] => {
  const P = OF_BY_ID[it.p] ?? OF_PLATS[1];
  const out: Live[] = [];
  out.push(lr(x, 214, 232, 176, 10, OF.card, OF.line));
  const bw = Math.round(P.label.length * 8.2) + 10;
  out.push(lr(x + 14, 228, bw, 16, 8, P.tint));
  out.push(lt(x + 14 + bw / 2, 239, P.label, "#ffffff", 8.5, 500, "middle"));
  out.push(lt(x + 14 + bw + 8, 239, OF_KIND[it.k] ?? it.k, OF.muted, 8.5));
  if (it.w) out.push(lt(x + 218, 239, it.w, OF.fade, 8.5, 400, "end"));

  const mx = x + 14, my = 248, mw = 204, mh = 70;
  if (it.k === "video") {
    out.push(lr(mx, my, mw, mh, 8, "url(#of-cover)"));
    out.push(lc(mx + mw / 2, my + mh / 2, 13, "#00000059"));
    out.push(lp("M" + (mx + mw / 2 - 3) + " " + (my + mh / 2 - 6) + "L" + (mx + mw / 2 + 7) + " " + (my + mh / 2) + "L" + (mx + mw / 2 - 3) + " " + (my + mh / 2 + 6) + "Z", "#ffffff"));
    if (it.d) {
      out.push(lr(mx + mw - 46, my + mh - 20, 38, 16, 4, "#00000073"));
      out.push(lt(mx + mw - 27, my + mh - 8, it.d, "#ffffff", 8, 400, "middle", "m"));
    }
  } else if (it.k === "list") {
    out.push(lr(mx, my, mw, mh, 8, P.tint));
    out.push(lr(mx, my, mw, mh, 8, "url(#of-fade)"));
    out.push(lt(mx + 12, my + 30, it.r ?? "·", "#ffffff", 26, 600));
    out.push(lt(mx + 12, my + mh - 10, "热榜", "#ffffffb3", 8.5));
    if (it.x) out.push(lt(mx + mw - 12, my + mh - 10, ofWrap(it.x, mw - 108, 8.5, 1)[0] ?? "", "#ffffffd9", 8.5, 400, "end"));
  } else if (it.k === "images" && !it.x) {
    out.push(lr(mx, my, mw, mh, 8, OF.wash));
    out.push(lr(mx + mw / 2 - 9, my + 20, 18, 13, 2, "none", OF.fade, 1.2));
    out.push(lt(mx + mw / 2, my + 48, "没有配图", OF.fade, 8.5, 400, "middle"));
  } else {
    out.push(lr(mx, my, mw, mh, 8, P.tint + "14", P.tint + "24"));
    out.push(lt(mx + 9, my + 18, "❝", P.tint, 11));
    ofWrap(it.x ?? "", mw - 24, 8.5, 2).forEach((ln, i) =>
      out.push(lt(mx + 12, my + 32 + i * 12, ln, "#4a463d", 8.5)),
    );
    out.push(lt(mx + 12, my + mh - 8, (it.k === "short" ? "文字动态 · " : "摘要 · ") + P.label, OF.fade, 8));
  }

  const tl = ofWrap(it.t, mw, 10.5, 2);
  const ty = tl.length > 1 ? 336 : 347;
  tl.forEach((ln, i) => out.push(lt(mx, ty + i * 13, ln, OF.ink, 10.5, 600)));
  if (it.k === "video" && it.x) out.push(lt(mx, 360, ofWrap(it.x, mw, 8.5, 1)[0] ?? "", OF.fade, 8.5));

  out.push(lc(mx + 6, 372, 6, P.tint));
  out.push(lt(mx + 6, 375, P.label.slice(0, 1), "#ffffff", 7, 600, "middle"));
  out.push(lt(mx + 16, 376, P.host, OF.fade, 8.5));
  if (it.l) out.push(lt(x + 218, 376, "♡ " + it.l, OF.fade, 8.5, 400, "end"));
  return out;
};

/** 顶栏 / 页头 / 追问条：静态外壳（可点的件在 OneFeedLive 里另画） */
const ofChrome = (): Live[] => [
  lr(0, 0, 800, 500, 0, OF.bg),
  // 顶栏：品牌
  lr(40, 46, 20, 20, 6, "#141619"),
  lt(50, 60, "O", "#ffffff", 11, 600, "middle"),
  lt(68, 61, "OneFeed", OF.ink, 13, 600),
  lt(134, 60, "feed · 7 sources", OF.fade, 8, 400, undefined, "m", 1),
  // 三条内容通道的容器（选中态在 OneFeedLive 里）
  lr(236, 45, 112, 22, 11, "#f9f6ee", OF.line),
  ll(40, 80, 760, 80, OF.line, 1),
  // 页头：标题 + 时间维度 + 排序
  lt(40, 99, "全部内容", OF.ink, 11.5, 600),
  lr(104, 87, 58, 20, 10, "none", OF.line),
  lr(107, 89, 26, 16, 8, OF.solid),
  lt(120, 100, "全部", OF.solidFg, 8.5, 500, "middle"),
  lt(147, 100, "今天", OF.muted, 8.5, 400, "middle"),
  lr(168, 87, 86, 20, 10, "none", OF.line),
  lr(171, 89, 42, 16, 8, OF.solid),
  lt(192, 100, "按新鲜度", OF.solidFg, 8.5, 500, "middle"),
  lt(235, 100, "按热度", OF.muted, 8.5, 400, "middle"),
  lr(262, 87, 76, 20, 10, "none", OF.line),
  lt(300, 100, "只看稍后再看", OF.fade, 8.5, 400, "middle"),
  lt(760, 100, "7 个平台 · 最近采集 19:51", OF.fade, 8.5, 400, "end"),
  // 平台条外框（胶囊本体是交互件，另行渲染）
  lr(40, 108, OF_RAIL_W, 28, 14, OF.bg, OF.line),
  // 追问条：AI 追问是真实功能，这里只画界面
  lr(40, 404, 720, 44, 12, OF.card, OF.line),
  lc(64, 426, 11, "#141619"),
  lc(64, 426, 5, "none", "#ffffff", 1.4),
  lt(88, 430, "问 OneFeed：帮我把今天 B 站和知乎的 AI 内容挑出来", OF.fade, 9.5),
  lr(624, 414, 58, 24, 12, "none", OF.line),
  lt(653, 430, "刷一刷", OF.muted, 8.5, 400, "middle"),
  lc(734, 426, 15, OF.solid),
  lp("M734 433V421M729 426L734 421L739 426", "none", "#ffffff", 1.6),
];

const OF_TABS = ["信息流", "关注", "收藏"];
/** 关注 / 收藏：真实项目未登录时的空态文案（FollowingPage.tsx） */
const OF_EMPTY: [string, string, string][] = [
  ["关注", "你关注的人发了什么 · 平台原生关注流，不混推荐", "关注流还没有内容"],
  ["收藏", "你收藏的作品 · 抖音收藏页，登录后才同步", "收藏还没有内容"],
];
const OF_CHIP_Y = 112;
const OF_CHIP_H = 20;
/** 顶栏右组：刷新 / 主题 / 插件市场 / 设置 */
const OF_ICONS: [number, string][] = [
  [596, "刷新全部平台"],
  [700, "切换主题"],
  [720, "插件市场"],
  [740, "设置"],
];

/**
 * 02 OneFeed 的成品层：真实界面。
 * 平台胶囊 = 文字层不动 + 独立遮罩层扫过去（真实项目 TabRail 的做法）；
 * 换平台时卡片先退场再逐张登场；顶栏三条通道切换走真实项目的切页过渡。
 */
function OneFeedLive({ index, tab, onTab }: { index: number; tab: number; onTab: (t: number) => void }) {
  const [sel, setSel] = useState(0);
  const [prev, setPrev] = useState(0);
  const [cards, leavingCards] = useExit(sel, 320);
  const [page, leavingPage] = useExit(tab, 260);
  const mounted = useRef(false);
  useEffect(() => {
    mounted.current = true;
  }, []);
  const shown = leavingCards ?? cards;
  const plat = OF_PLATS[shown] ?? OF_PLATS[0];
  const summary =
    shown === 0
      ? "库里共 589 条；主要来自 知乎热榜 144 条、B 站 120 条、抖音 110 条"
      : "筛出 " + plat.count + " 条 " + plat.label + " 内容，共 " + plat.count + " 条命中";
  const stop = (e: { stopPropagation: () => void }) => e.stopPropagation();
  const pick = (i: number) => {
    if (i === sel) return;
    setPrev(sel);
    setSel(i);
  };

  /* 遮罩从上一颗胶囊的位置与宽度长到这一颗：位移与宽度都走 transform */
  const x1 = OF_CHIP_X[sel] ?? 0;
  const w1 = ofChipW(OF_PLATS[sel] ?? OF_PLATS[0]);
  const x0 = OF_CHIP_X[prev] ?? x1;
  const w0 = ofChipW(OF_PLATS[prev] ?? OF_PLATS[0]);
  const dx = x0 - x1;
  const dxR = x0 + w0 - (x1 + w1);
  const sx = (w0 - OF_CHIP_H) / Math.max(1, w1 - OF_CHIP_H);
  const pill = (cls: string, fill?: string) => (
    <>
      <circle className={cls} cx={x1 + OF_CHIP_H / 2} cy={OF_CHIP_Y + OF_CHIP_H / 2} r={OF_CHIP_H / 2} fill={fill} style={{ "--dx": `${dx}px`, "--sx": "1" } as CSSProperties} />
      <rect className={cls + " of-mask__mid"} x={x1 + OF_CHIP_H / 2 - 0.5} y={OF_CHIP_Y} width={Math.max(1, w1 - OF_CHIP_H + 1)} height={OF_CHIP_H} fill={fill} style={{ "--dx": `${dx}px`, "--sx": String(sx) } as CSSProperties} />
      <circle className={cls} cx={x1 + w1 - OF_CHIP_H / 2} cy={OF_CHIP_Y + OF_CHIP_H / 2} r={OF_CHIP_H / 2} fill={fill} style={{ "--dx": `${dxR}px`, "--sx": "1" } as CSSProperties} />
    </>
  );

  return (
    <>
      <g aria-hidden="true">
        {ofChrome().map((s, i) => (
          <LSh key={i} s={s} />
        ))}
      </g>

      {/* 顶栏：三条内容通道 + 右组按钮（切页时它们不跟着抖） */}
      <g role="tablist" aria-label="内容视图">
        {OF_TABS.map((label, i) => {
          const x = 239 + i * 36;
          const on = i === tab;
          return (
            <g
              key={label}
              className="of-tab"
              role="tab"
              tabIndex={0}
              aria-selected={on}
              aria-label={label}
              onClick={() => onTab(i)}
              onKeyDown={(e) => {
                e.stopPropagation();
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  onTab(i);
                }
              }}
              onPointerDown={stop}
              onPointerUp={stop}
            >
              <rect className={on ? "of-tab__on" : "of-tab__bg"} x={x} y={47} width={36} height={18} rx={9} fill={on ? OF.bg : "none"} />
              <text x={x + 18} y={60} textAnchor="middle" fontSize={9} fontWeight={on ? 500 : 400} fill={on ? OF.ink : OF.muted}>
                {label}
              </text>
              <rect x={x} y={47} width={36} height={18} rx={9} fill="none" pointerEvents="all" />
            </g>
          );
        })}
      </g>
      <g>
        <rect x={616} y={45} width={70} height={22} rx={11} fill="none" stroke={OF.line} />
        <circle cx={628} cy={56} r={3} fill={OF.accent} />
        <text x={637} y={59.5} fontSize={8.5} fill={OF.muted}>
          589 条
        </text>
        {OF_ICONS.map(([cx, label], i) => (
          <g key={label} className="of-icon" role="button" tabIndex={0} aria-label={label} onClick={stop} onPointerDown={stop} onPointerUp={stop}>
            <circle className="of-icon__bg" cx={cx} cy={57} r={9} fill="none" />
            {i === 0 ? (
              <>
                <circle cx={cx} cy={57} r={6} fill="none" stroke={OF.fade} strokeWidth={1.3} />
                <path d={`M${cx + 5.5} 51.5a5.5 5.5 0 1 0 0.7 6.9`} fill="none" stroke={OF.fade} strokeWidth={1.3} />
              </>
            ) : i === 1 ? (
              <path d={`M${cx + 3} 51.5a6 6 0 1 0 0 9a7 7 0 0 1 0-9z`} fill={OF.fade} />
            ) : i === 2 ? (
              <>
                <rect x={cx - 3.5} y={53} width={3.5} height={3.5} rx={1} fill={OF.fade} />
                <rect x={cx + 1} y={53} width={3.5} height={3.5} rx={1} fill={OF.fade} />
                <rect x={cx - 3.5} y={57.5} width={3.5} height={3.5} rx={1} fill={OF.fade} />
                <rect x={cx + 1} y={57.5} width={3.5} height={3.5} rx={1} fill={OF.fade} />
              </>
            ) : (
              <>
                <circle cx={cx} cy={57} r={6} fill="none" stroke={OF.fade} strokeWidth={1.3} />
                <circle cx={cx} cy={52.5} r={1.1} fill={OF.fade} />
                <circle cx={cx} cy={57} r={1.1} fill={OF.fade} />
                <circle cx={cx} cy={61.5} r={1.1} fill={OF.fade} />
              </>
            )}
            <circle cx={cx} cy={57} r={9} fill="none" pointerEvents="all" />
          </g>
        ))}
      </g>

      {/* 内容区：切页时整屏换，带真实项目的进出场 */}
      <g key={page} className={mounted.current ? "of-page of-page--in" : "of-page"} data-out={leavingPage !== null ? true : undefined}>
        {page === 0 ? (
          <>
            {/* 一句话筛：真 input，聚焦态由 :focus-within 接管 */}
            <g className="of-filter">
              <rect x={40} y={144} width={720} height={34} rx={10} fill={OF.card} stroke={OF.line} />
              <rect className="of-filter__ring" x={40} y={144} width={720} height={34} rx={10} fill="none" stroke={OF.ink} strokeOpacity={0.25} strokeWidth={1.2} />
              <circle cx={60} cy={161} r={4} fill="none" stroke={OF.fade} strokeWidth={1.4} />
              <line x1={63} y1={164} x2={67} y2={168} stroke={OF.fade} strokeWidth={1.4} />
              <foreignObject x={72} y={147} width={612} height={28}>
                <input
                  className="of-input"
                  placeholder="用一句话筛，比如「只看今天 B 站的 AI」"
                  aria-label="用一句话筛选"
                  onClick={stop}
                  onPointerDown={stop}
                  onPointerUp={stop}
                  onKeyDown={stop}
                />
              </foreignObject>
              <rect x={698} y={150} width={54} height={22} rx={8} fill={OF.solid} />
              <text x={725} y={165} textAnchor="middle" fontSize={9} fontWeight={500} fill={OF.solidFg}>
                筛选
              </text>
            </g>
            <text x={40} y={199} fontSize={9} fill={OF.muted} data-of-summary>
              {summary}
            </text>

            {/* 卡片：换平台时先退场，再逐张登场 */}
            <g aria-hidden="true">
              {plat.items.slice(0, 3).map((it, i) => {
                const x = 40 + i * 244;
                return (
                  <g
                    key={shown + "-" + i}
                    className="of-card"
                    data-out={leavingCards !== null ? true : undefined}
                    style={{ "--j": String(i), "--i": String(2 - i) } as CSSProperties}
                  >
                    {ofCard(x, it).map((s, k) => (
                      <LSh key={k} s={s} />
                    ))}
                    <rect className="of-card__ring" x={x} y={214} width={232} height={176} rx={10} fill="none" stroke={OF.ink} strokeOpacity={0.25} strokeWidth={1.2} />
                    <line className="of-card__shadow" x1={x + 10} y1={391} x2={x + 222} y2={391} stroke={OF.ink} strokeOpacity={0.07} strokeWidth={1.2} />
                  </g>
                );
              })}
            </g>

            {/* 平台胶囊：文字层永远不动，选中靠下面那层遮罩扫过去 */}
            <g>
              {OF_PLATS.map((p, i) => {
                const x = OF_CHIP_X[i] ?? 0;
                const w = ofChipW(p);
                const on = i === sel;
                return (
                  <g
                    key={p.id}
                    className="of-chip"
                    data-of={p.id}
                    role="button"
                    tabIndex={0}
                    aria-pressed={on}
                    aria-label={"按平台筛选：" + p.label + "，" + p.count + " 条"}
                    onClick={() => pick(i)}
                    onKeyDown={(e) => {
                      e.stopPropagation();
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        pick(i);
                      }
                    }}
                    onPointerDown={stop}
                    onPointerUp={stop}
                  >
                    <rect className="of-chip__bg" x={x} y={OF_CHIP_Y} width={w} height={OF_CHIP_H} rx={10} fill="none" />
                    {p.tint ? <circle cx={x + 13} cy={122} r={3.5} fill={p.tint} /> : null}
                    <text x={x + (p.tint ? 23 : 11)} y={125.5} fontSize={9.5} fill={OF.muted}>
                      {p.label}
                    </text>
                    <text x={x + w - 10} y={125.5} textAnchor="end" fontSize={8.5} fill={OF.fade}>
                      {p.count}
                    </text>
                    <rect className="of-chip__ring" x={x - 1.2} y={OF_CHIP_Y - 1.2} width={w + 2.4} height={OF_CHIP_H + 2.4} rx={11.2} fill="none" stroke={OF.ink} strokeOpacity={0.25} strokeWidth={1.4} />
                    <rect x={x} y={OF_CHIP_Y} width={w} height={OF_CHIP_H} rx={10} fill="none" pointerEvents="all" />
                  </g>
                );
              })}
            </g>

            {/* 选中遮罩：黑胶囊滑过去，里面放一份反色副本，clip 跟着胶囊走 */}
            {prev !== sel ? <rect key={"b" + sel} className="of-bloom" x={x1} y={OF_CHIP_Y} width={w1} height={OF_CHIP_H} rx={10} fill={OF.solid} /> : null}
            <clipPath key={"c" + sel} id={`of-mask-clip-${index}`}>
              {pill("of-mask__p")}
            </clipPath>
            <g key={"m" + sel} aria-hidden="true">
              {pill("of-mask__p", OF.solid)}
            </g>
            <g clipPath={`url(#of-mask-clip-${index})`} aria-hidden="true">
              {OF_PLATS.map((p, i) => {
                const x = OF_CHIP_X[i] ?? 0;
                const w = ofChipW(p);
                return (
                  <g key={p.id}>
                    {p.tint ? <circle cx={x + 13} cy={122} r={3.5} fill={p.tint} /> : null}
                    <text x={x + (p.tint ? 23 : 11)} y={125.5} fontSize={9.5} fill={OF.solidFg}>
                      {p.label}
                    </text>
                    <text x={x + w - 10} y={125.5} textAnchor="end" fontSize={8.5} fill="#ffffff99">
                      {p.count}
                    </text>
                  </g>
                );
              })}
            </g>
          </>
        ) : (
          <g aria-hidden="true">
            <text x={40} y={112} fontSize={12} fontWeight={600} fill={OF.ink}>
              {OF_EMPTY[page - 1]?.[0]}
            </text>
            <text x={40} y={128} fontSize={9} fill={OF.muted}>
              {OF_EMPTY[page - 1]?.[1]}
            </text>
            <rect x={40} y={150} width={720} height={240} rx={12} fill={OF.card} stroke={OF.line} />
            <circle cx={400} cy={246} r={16} fill="none" stroke={OF.fade} strokeWidth={1.4} />
            <text x={400} y={288} textAnchor="middle" fontSize={11} fontWeight={500} fill={OF.ink}>
              {OF_EMPTY[page - 1]?.[2]}
            </text>
          </g>
        )}
      </g>
    </>
  );
}

/* 03 DSH 插件生态：五个插件的真实仓库信息 */
const DSH_PLUGINS: [string, string, string, string][] = [
  ["dsh-plugin-autoupdate", "0.3.2", "Applies only allowed versions, snapshots & rolls back", "publieople/dsh-plugin-autoupdate"],
  ["dsh-chat-offscreen", "0.1.0", "Skip layout/paint for off-screen transcript rows", "publieople/dsh-chat-offscreen"],
  ["dsh-omniroute-models", "0.2.5", "Searchable multi-select model manager", "publieople/dsh-omniroute-models"],
  ["dsh-pack-maker", "0.1.4", "Export / import portable .dshpack bundles", "publieople/dsh-pack-maker"],
  ["dsh-autostart", "0.1.0", "systemd user service autostarts dsh web", "publieople/dsh-autostart"],
];
const DSHP = {
  bg: "#12141a", card: "#1b1e26", line: "#2b303b", ink: "#e8ebf2",
  muted: "#99a2b2", fade: "#6b7484", accent: "#4c8dff",
};
const dshLive = (): Live[] => {
  const out: Live[] = [
    lr(0, 0, 800, 500, 0, DSHP.bg),
    lt(40, 48, "DSH PLUGIN ECOSYSTEM", DSHP.accent, 9, 500, undefined, "m", 1.4),
    lt(40, 74, "DeepSeek Harness 插件生态", DSHP.ink, 16, 600),
    lt(760, 48, "5 个开源插件 · MIT", DSHP.fade, 9, 400, "end", "m"),
    lt(760, 72, "harness 0.1.0-rc.8", DSHP.accent, 9, 400, "end", "m"),
    ll(40, 86, 760, 86, DSHP.line, 1),
    // 连线：核心右缘 → 竖向母线 → 每张卡左缘，全程在卡片之外
    ll(DSH_CORE.x + DSH_CORE.w, 255, DSH_BUS_X, 255, DSHP.line, 1),
    ll(DSH_BUS_X, dshCY(0), DSH_BUS_X, dshCY(4), DSHP.line, 1),
    ...[0, 1, 2, 3, 4].map((i): Live => ll(DSH_BUS_X, dshCY(i), DSH_CARD.x, dshCY(i), DSHP.line, 1)),
    // 核心
    lr(DSH_CORE.x, DSH_CORE.y, DSH_CORE.w, DSH_CORE.h, 12, DSHP.card, DSHP.line),
    lr(DSH_CORE.x + 18, DSH_CORE.y + 18, 22, 22, 5, DSHP.accent),
    lt(DSH_CORE.x + 50, DSH_CORE.y + 35, "DSH", DSHP.ink, 15, 600),
    lt(DSH_CORE.x + 18, DSH_CORE.y + 56, "harness core", DSHP.fade, 8.5, 400, undefined, "m"),
    lr(DSH_CORE.x + 18, DSH_CORE.y + 62, 78, 15, 7, "#4c8dff26"),
    lt(DSH_CORE.x + 27, DSH_CORE.y + 73, "0.1.0-rc.8", DSHP.accent, 8.5, 500, undefined, "m"),
  ];
  DSH_PLUGINS.forEach(([name, ver, desc, repo], i) => {
    const y = dshCardY(i);
    out.push(
      lr(DSH_CARD.x, y, DSH_CARD.w, DSH_CARD.h, 10, DSHP.card, DSHP.line),
      lt(DSH_CARD.x + 16, y + 21, name, DSHP.ink, 10.5, 500, undefined, "m"),
      lr(DSH_CARD.x + DSH_CARD.w - 62, y + 10, 46, 15, 7.5, "#4c8dff26"),
      lt(DSH_CARD.x + DSH_CARD.w - 39, y + 21, ver, DSHP.accent, 8.5, 500, "middle", "m"),
      lt(DSH_CARD.x + 16, y + 37, desc, DSHP.muted, 9),
      lt(DSH_CARD.x + 16, y + 50, repo, DSHP.fade, 8, 400, undefined, "m"),
    );
  });
  return out;
};

/* 03 DSH：底部安装命令（各仓库 README 里的真实命令），随聚焦插件变化 */
const DSH_CMDS = [
  "dsh plugin --profile web add dsh-plugin-autoupdate",
  "dsh plugin --profile web add github:publieople/dsh-chat-offscreen",
  "dsh plugin --profile web add github:publieople/dsh-omniroute-models#v0.2.5",
  "dsh plugin --profile web add https://github.com/publieople/dsh-pack-maker/releases/latest/download/dsh-pack-maker-0.1.4.tgz",
  "dsh plugin --profile web add github:publieople/dsh-autostart",
];
const GLYPHS = "01<>/_#*+=-xyz";
/** 乱码要在首帧就接管，别先闪一下完整命令（服务端没有 layout effect） */
const useIso = typeof window === "undefined" ? useEffect : useLayoutEffect;

/** 换内容时先让旧的一屏退场，再让新的进场（真实项目 pageVariants / 刷新演出的同款时序） */
function useExit<T>(value: T, ms: number) {
  const [shown, setShown] = useState(value);
  const [leaving, setLeaving] = useState<T | null>(null);
  useEffect(() => {
    if (value === shown) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setShown(value);
      return;
    }
    setLeaving(shown);
    const t = window.setTimeout(() => {
      setLeaving(null);
      setShown(value);
    }, ms);
    return () => window.clearTimeout(t);
  }, [value, shown, ms]);
  return [shown, leaving] as const;
}

/** 命令条：换插件时乱码解码，点一下复制；成品层不在视口里时直接落字，不跑 rAF */
function DshCommand({ step, off }: { step: number; off: boolean }) {
  const cmd = DSH_CMDS[step] ?? DSH_CMDS[0];
  const ref = useRef<SVGTextElement>(null);
  const done = useRef("");
  const [note, setNote] = useState("复制");
  useIso(() => {
    const el = ref.current;
    if (!el) return;
    if (off || done.current === cmd) {
      el.textContent = cmd;
      done.current = cmd;
      return;
    }
    done.current = cmd;
    const t0 = performance.now();
    let raf = 0;
    const tick = () => {
      const p = Math.min(1, (performance.now() - t0) / 620);
      const n = Math.floor(p * cmd.length);
      let s = cmd.slice(0, n);
      for (let i = n; i < Math.min(cmd.length, n + 4); i++) s += cmd[i] === " " ? " " : GLYPHS[(Math.random() * GLYPHS.length) | 0];
      el.textContent = s;
      if (p < 1) raf = requestAnimationFrame(tick);
      else el.textContent = cmd;
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [cmd, off]);
  const copy = async () => {
    let ok = false;
    try {
      await navigator.clipboard.writeText(cmd);
      ok = true;
    } catch {
      const ta = document.createElement("textarea");
      ta.value = cmd;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      try {
        ok = document.execCommand("copy");
      } catch {
        ok = false;
      }
      ta.remove();
    }
    setNote(ok ? "已复制" : "复制失败");
    window.setTimeout(() => setNote("复制"), 1400);
  };
  const stop = (e: ReactPointerEvent) => e.stopPropagation();
  return (
    <g>
      <rect x={40} y={420} width={720} height={42} rx={10} fill="#171a21" stroke={DSHP.line} />
      <text x={56} y={446} fontSize={9} fill={DSHP.fade} className="lv-m">$</text>
      <text ref={ref} x={68} y={446} fontSize={8.4} fill={DSHP.accent} className="lv-m" data-dsh-cmd>
        {cmd}
      </text>
      <g
        className="of-copy"
        data-dsh-copy
        role="button"
        tabIndex={0}
        aria-label="复制安装命令"
        onClick={() => void copy()}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            void copy();
          }
        }}
        onPointerDown={stop}
        onPointerUp={stop}
      >
        <rect className="of-copy__bg" x={694} y={429} width={58} height={24} rx={12} fill="none" stroke={DSHP.line} pointerEvents="all" />
        <text x={723} y={445} textAnchor="middle" fontSize={9} fill={note === "复制" ? DSHP.muted : DSHP.accent} data-dsh-copy-note>
          {note}
        </text>
      </g>
    </g>
  );
}

const SCENES: Record<ArtSpec["variant"], () => Scene> = {
  museum,
  onefeed,
  dsh,
};

function Sh({ s, build }: { s: Shape; build: boolean }) {
  const cls = s.c ?? "wire";
  const draw = build && !!s.dr;
  const attrs = {
    className: cls,
    pathLength: draw ? 1 : undefined,
    "data-b-draw": draw ? true : undefined,
    "data-b-in": build && !s.dr ? true : undefined,
  };
  switch (s.t) {
    case "line":
      return <path d={`M${s.x1} ${s.y1}L${s.x2} ${s.y2}`} {...attrs} />;
    case "rect":
      return <rect x={s.x} y={s.y} width={s.w} height={s.h} rx={s.rx} {...attrs} />;
    case "circle":
      return <path d={`M${s.cx - s.r} ${s.cy}a${s.r} ${s.r} 0 1 0 ${s.r * 2} 0a${s.r} ${s.r} 0 1 0 ${-s.r * 2} 0`} {...attrs} />;
    case "ellipse":
      return <path d={ellipseD(s.cx, s.cy, s.rx, s.ry)} {...attrs} />;
    case "tx":
      return (
        <text
          x={s.x}
          y={s.y}
          className={s.c ?? "lbl"}
          textAnchor={s.a}
          style={s.fs ? { fontSize: s.fs } : undefined}
          data-b-in={build ? true : undefined}
        >
          {s.s}
        </text>
      );
  }
}

function LSh({ s }: { s: Live }) {
  switch (s.t) {
    case "r":
      return <rect x={s.x} y={s.y} width={s.w} height={s.h} rx={s.rx} fill={s.f} stroke={s.s} strokeWidth={s.sw} opacity={s.op} />;
    case "t":
      return (
        <text
          x={s.x}
          y={s.y}
          fill={s.f}
          fontSize={s.fs}
          fontWeight={s.fw}
          textAnchor={s.a}
          letterSpacing={s.ls || undefined}
          opacity={s.op}
          className={`lv-${s.ff}`}
        >
          {s.v}
        </text>
      );
    case "l":
      return <line x1={s.x1} y1={s.y1} x2={s.x2} y2={s.y2} stroke={s.s} strokeWidth={s.sw} strokeDasharray={s.d} opacity={s.op} strokeLinecap={s.cap} />;
    case "c":
      return <circle cx={s.cx} cy={s.cy} r={s.r} fill={s.f} stroke={s.s} strokeWidth={s.sw} opacity={s.op} />;
    case "p":
      return <path d={s.d} fill={s.f} stroke={s.s} strokeWidth={s.sw} strokeDasharray={s.dash} opacity={s.op} strokeLinecap={s.cap} strokeLinejoin={s.join} />;
  }
}

/**
 * 作品区的蓝图插画：
 * plot（测绘）→ build（施工描线）→ live（上线：该项目真实设计，逐态高亮）。
 */
export function WorkArt({ spec, index, step }: { spec: ArtSpec; index: number; step: number }) {
  const { plot, build, live, focus, grad, fg, railBg, railFg } = SCENES[spec.variant]();
  const n = focus.length;
  /* OneFeed 的成品层要能被点（平台胶囊 / 顶栏标签），所以这一幅不能整体对读屏隐藏 */
  const isOF = spec.variant === "onefeed";
  const isDSH = spec.variant === "dsh";
  /* 成品层不在视口里时停掉动画与定时器，别拖慢首屏 */
  const svgRef = useRef<SVGSVGElement>(null);
  const [off, setOff] = useState(true);
  const [ofTab, setOfTab] = useState(0);
  useEffect(() => {
    const el = svgRef.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setOff(!e.isIntersecting), { threshold: 0.01 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <svg ref={svgRef} viewBox="0 0 800 500" preserveAspectRatio="xMidYMid meet" aria-hidden={isOF ? undefined : "true"}>
      <defs>
        <pattern id={`wsg-${index}`} width="20" height="20" patternUnits="userSpaceOnUse">
          <path d="M20 0H0V20" fill="none" stroke="currentColor" strokeOpacity=".09" />
        </pattern>
        {grad?.map((g) => (
          <linearGradient key={g.id} id={g.id} x1="0" y1="0" x2={g.x2 ?? "0"} y2={g.y2 ?? "1"}>
            {g.stops.map(([off, col], i) => (
              <stop key={i} offset={off} stopColor={col} />
            ))}
          </linearGradient>
        ))}
      </defs>
      <rect width="800" height="500" fill={`url(#wsg-${index})`} />

      {/* ── plot：测绘层 ── */}
      <g className="plot" aria-hidden="true">
        {plot.map((s, i) => (
          <Sh key={`p${i}`} s={s} build />
        ))}
      </g>

      {/* ── build：施工层 ── */}
      <g className="build" aria-hidden="true">
        {build.map((s, i) => (
          <Sh key={`b${i}`} s={s} build />
        ))}
      </g>

      {/* ── live：上线层（该项目真实设计，不是蓝图填实） ── */}
      <g className="live" data-live data-off={off ? true : undefined}>
        <clipPath id={`ws-live-${index}`}>
          <rect width="800" height="500" data-live-clip />
        </clipPath>
        <g clipPath={`url(#ws-live-${index})`}>
          {isOF ? (
            <OneFeedLive index={index} tab={ofTab} onTab={setOfTab} />
          ) : (
            live.map((s, i) => (
              <LSh key={`l${i}`} s={s} />
            ))
          )}
          {/* OneFeed 切到关注 / 收藏时，逐态高亮框画的是信息流那一屏，得跟着收起来 */}
          {!isOF || ofTab === 0 ? (
            <g aria-hidden="true">
              {focus.map((fs, i) => (
                <g key={`f${i}`} className="live-state" data-on={i === step ? true : undefined}>
                  {fs.map((s, j) => (
                    <LSh key={`j${j}`} s={s} />
                  ))}
                </g>
              ))}
            </g>
          ) : null}
          {isDSH ? <DshCommand step={step} off={off} /> : null}
          <g aria-hidden="true">
            <rect x="40" y="486" width="110" height="2" fill={railBg} />
            <rect x="40" y="486" width={(110 * (step + 1)) / n} height="2" fill={railFg} />
            <text x="760" y="490" textAnchor="end" className="lv-m" fill={fg} fontSize="9" data-ws-counter>
              {`0${step + 1} / 0${n}`}
            </text>
          </g>
        </g>
        <path d="M0 0V500" className="scan" data-live-scan />
      </g>
    </svg>
  );
}