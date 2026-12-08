"use client";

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
const lt = (x: number, y: number, v: string, f: string, fs: number, fw = 400, a?: "middle" | "end", ff: "s" | "m" | "d" = "s", ls = 0): Live => ({
  t: "t", x, y, v, f, fs, fw, a, ff, ls,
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
  live: onefeedLive(),
  grad: [{ id: "of-cover", x2: "0.4", y2: "1", stops: [["0", "#c79a6b"], ["0.6", "#9a6a41"], ["1", "#6b4526"]] }],
  fg: OF.fade,
  railBg: OF.line,
  railFg: OF.accent,
  focus: [
    [lr(40, 110, 620, 22, 11, "none", "#b45309", 1.6)],
    [lr(40, 214, 232, 176, 10, "none", "#b45309", 1.6)],
    [lr(40, 404, 720, 44, 12, "none", "#b45309", 1.6)],
  ],
});

/* ── 03 DSH 插件生态：蓝图 ── */
const DSH_NODES = ["自动更新", "离屏渲染", "模型管理", "配置包", "开机自启"];
const DSH_POS = DSH_NODES.map((_, i) => {
  const a = ((-90 + i * 72) * Math.PI) / 180;
  return { x: 400 + 250 * Math.cos(a), y: 260 + 140 * Math.sin(a) };
});
const dsh = (): Scene => ({
  plot: [
    { t: "ellipse", cx: 400, cy: 260, rx: 250, ry: 140, c: "guide" },
    ...DSH_POS.map((p): Shape => seg(400, 260, p.x, p.y, "guide")),
    lbl(400, 60, "五个插件节点", "lbl lbl--sm lbl--a", "middle"),
    lbl(40, 392, "manifest 声明", "lbl lbl--sm lbl--a"),
  ],
  build: [
    disc(400, 260, 54),
    disc(400, 260, 34, "acc-line"),
    out(400, 268, "DSH", 24, "middle"),
    ...DSH_POS.flatMap((p, i): Shape[] => [
      plate(p.x - 75, p.y - 20, 150, 40, 6),
      disc(p.x - 60, p.y, 3, "acc-fill"),
      out(p.x + 8, p.y + 5, DSH_NODES[i] ?? "", 13, "middle"),
    ]),
    plate(40, 400, 240, 60, 6),
    bar(56, 416, 208), bar(56, 428, 176), bar(56, 440, 120),
    plate(620, 400, 120, 40, 6),
    lbl(632, 425, "0.1.0-rc.8"),
  ],
  live: dshLive(),
  fg: DSHP.fade,
  railBg: DSHP.line,
  railFg: DSHP.accent,
  focus: DSH_POS.map((p): Live[] => [lr(p.x - 88, p.y - 29, 176, 58, 10, "none", "#4c8dff", 1.6)]),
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

/* 02 OneFeed：按 web/src/theme.css 与 design/app-feed.png 的真实设计 */
const OF = {
  bg: "#fdfbf7", card: "#fffefb", wash: "#f4efe4", ink: "#1a1a1a",
  muted: "#57534b", fade: "#8b8578", line: "#e6e0d4", solid: "#1c1c1c",
  solidFg: "#ffffff", accent: "#b45309",
};
const OF_PLATS: [string, string, string][] = [
  ["B 站", "120", "#00A1D6"], ["小红书", "86", "#FF2442"], ["抖音", "110", "#FE2C55"],
  ["掘金", "23", "#1E80FF"], ["V2EX", "50", "#778087"], ["知乎", "56", "#0084FF"],
  ["知乎热榜", "144", "#0084FF"],
];
const onefeedLive = (): Live[] => {
  const out: Live[] = [
    lr(0, 0, 800, 500, 0, OF.bg),
    // 顶栏
    lr(40, 48, 18, 18, 5, "#141619"),
    lc(49, 57, 5, "none", "#ffffff", 2.4),
    lt(66, 62, "OneFeed", OF.ink, 14, 600),
    lt(132, 61, "FEED · 7 SOURCES", OF.fade, 8.5, 400, undefined, "m", 1),
    lt(556, 61, "589 条 · 最近采集 19:51", OF.fade, 9, 400, undefined, "m"),
    lc(700, 57, 6, "none", OF.fade, 1.4),
    lc(730, 57, 6, "none", OF.fade, 1.4),
    lc(758, 57, 6, "none", OF.fade, 1.4),
    ll(40, 80, 760, 80, OF.line, 1),
    // 时间维度
    lt(40, 97, "全部内容", OF.ink, 11, 600),
    lt(98, 97, "全部", OF.muted, 11),
    lt(134, 97, "今天", OF.muted, 11),
    lr(166, 82, 68, 22, 11, OF.solid),
    lt(180, 97, "按新鲜度", OF.solidFg, 10, 500),
    lt(246, 97, "按热度", OF.muted, 10),
    // 平台筛选
    lr(40, 110, 64, 22, 11, OF.solid),
    lt(52, 125, "全部 589", OF.solidFg, 9.5, 500),
    ...OF_PLATS.flatMap(([name, n, tint], i): Live[] => {
      const x = 112 + i * 76;
      const w = name.length > 3 ? 92 : 72;
      return [
        lr(x, 110, w, 22, 11, "none", OF.line),
        lc(x + 13, 121, 3, tint),
        lt(x + 22, 125, name + " " + n, OF.ink, 9.5),
      ];
    }),
    // 一句话筛
    lr(40, 144, 720, 38, 10, OF.card, OF.line),
    lc(62, 163, 5, "none", OF.fade, 1.5),
    lt(76, 167, "用一句话筛，比如「只看今天 B 站的 AI」", OF.fade, 10.5),
    lr(686, 150, 66, 26, 13, OF.solid),
    lt(706, 167, "筛选", OF.solidFg, 10, 500),
    lt(40, 198, "库里共 589 条；主要来自 知乎热榜 144 条、B 站 120 条、抖音 110 条；同一件事最多有 4 个平台在讲：为什么现在的中小学课开始卷秋假？", OF.muted, 9.5),
  ];
  // 三张卡（真实卡片内容）
  out.push(
    lr(40, 214, 232, 176, 10, OF.card, OF.line),
    lr(54, 228, 42, 16, 8, "#778087"),
    lt(62, 239, "V2EX", "#ffffff", 8.5, 500),
    lt(104, 239, "动态", OF.fade, 8.5),
    lt(54, 266, "iOS 原生多论坛客户端：V2EX / NGA", OF.ink, 10.5, 600),
    lt(54, 281, "/ Linux .do / Chiphell / 4D4Y 一个 App", OF.ink, 10.5, 600),
    lt(54, 304, "平时同时逛好几个论坛，来回切有点烦。", OF.muted, 9.5),
    lt(54, 318, "之前一直用论坛助手，支持的论坛多。", OF.muted, 9.5),
    lt(54, 344, "V2EX", OF.fade, 9),
    lt(258, 344, "9 小时前", OF.fade, 9, 400, "end"),
    // 视频卡：封面 + 播放键 + 时长
    lr(284, 214, 232, 176, 10, OF.card, OF.line),
    lr(298, 228, 204, 104, 8, "url(#of-cover)"),
    lc(400, 280, 16, "#ffffff26"),
    lp("M396 274 L406 280 L396 286 Z", "#ffffff"),
    lr(462, 312, 32, 16, 4, "#00000073"),
    lt(468, 324, "8:42", "#ffffff", 8.5, 400, undefined, "m"),
    lt(298, 350, "母狮拒绝自己的白化幼崽，雄狮接下来的举动", OF.ink, 10.5, 600),
    lt(298, 364, "令人意外 #狮子 #万物皆有灵性", OF.fade, 9),
    lt(298, 380, "一齐说动物 · 5 小时前 · ♡ 287", OF.fade, 8.5),
    // 引用卡
    lr(528, 214, 232, 176, 10, OF.card, OF.line),
    lt(542, 242, "睡前安排了一整晚的 agent 全自动任务，", OF.ink, 10.5, 600),
    lt(542, 257, "一觉醒来被 Windows 自动更新重新启杀了", OF.ink, 10.5, 600),
    ll(542, 272, 542, 320, OF.line, 1),
    lt(552, 288, "期待在醒来时看到项目做好上线发布的页面，", OF.muted, 9.5),
    lt(552, 302, "结果被 Windows 登录页面迎接。", OF.muted, 9.5),
    lt(542, 344, "V2EX", OF.fade, 9),
    lt(746, 344, "12 小时前", OF.fade, 9, 400, "end"),
    // AI 唤起器
    lr(40, 404, 720, 44, 12, OF.card, OF.line),
    lc(64, 426, 10, "#141619"),
    lc(64, 426, 4, "none", "#ffffff", 1.6),
    lt(86, 430, "问 OneFeed：帮我把今天 B 站和知乎的 AI 内容挑出来", OF.fade, 10.5),
    lt(644, 430, "刷一刷", OF.fade, 9, 400, undefined, "m"),
    lc(734, 426, 15, OF.solid),
    ll(734, 426, 734, 420, "#ffffff", 1.6),
    ll(729, 425, 734, 420, "#ffffff", 1.6),
    ll(739, 425, 734, 420, "#ffffff", 1.6),
  );
  return out;
};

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
  ];
  // 核心
  out.push(
    lr(320, 216, 160, 88, 12, DSHP.card, DSHP.line),
    lr(338, 232, 22, 22, 5, DSHP.accent),
    lt(370, 249, "DSH", DSHP.ink, 14, 600),
    lt(338, 272, "harness core", DSHP.fade, 8.5, 400, undefined, "m"),
    lr(338, 280, 78, 15, 7, "#4c8dff26"),
    lt(347, 291, "0.1.0-rc.8", DSHP.accent, 8.5, 500, undefined, "m"),
  );
  // 连线 + 插件卡
  DSH_POS.forEach((p, i) => {
    const [name, ver, desc, repo] = DSH_PLUGINS[i] ?? ["", "", "", ""];
    out.push(ll(400, 260, p.x, p.y, DSHP.line, 1));
    out.push(
      lr(p.x - 88, p.y - 29, 176, 58, 10, DSHP.card, DSHP.line),
      lt(p.x - 76, p.y - 12, name, DSHP.ink, 9.5, 500, undefined, "m"),
      lr(p.x + 48, p.y - 24, 34, 14, 7, "#4c8dff26"),
      lt(p.x + 54, p.y - 13, ver, DSHP.accent, 8, 500, undefined, "m"),
      lt(p.x - 76, p.y + 4, desc, DSHP.muted, 8.5),
      lt(p.x - 76, p.y + 22, repo, DSHP.fade, 7.5, 400, undefined, "m"),
    );
  });
  out.push(
    lr(40, 420, 720, 42, 10, "#171a21", DSHP.line),
    lt(56, 446, "$ dsh plugin install dsh-plugin-autoupdate", DSHP.accent, 9.5, 400, undefined, "m"),
    lt(744, 446, "cordis plugin · MIT", DSHP.fade, 8.5, 400, "end", "m"),
  );
  return out;
};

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

  return (
    <svg viewBox="0 0 800 500" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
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
      <g className="plot">
        {plot.map((s, i) => (
          <Sh key={`p${i}`} s={s} build />
        ))}
      </g>

      {/* ── build：施工层 ── */}
      <g className="build">
        {build.map((s, i) => (
          <Sh key={`b${i}`} s={s} build />
        ))}
      </g>

      {/* ── live：上线层（该项目真实设计，不是蓝图填实） ── */}
      <g className="live" data-live>
        <clipPath id={`ws-live-${index}`}>
          <rect width="800" height="500" data-live-clip />
        </clipPath>
        <g clipPath={`url(#ws-live-${index})`}>
          {live.map((s, i) => (
            <LSh key={`l${i}`} s={s} />
          ))}
          {focus.map((fs, i) => (
            <g key={`f${i}`} className="live-state" data-on={i === step ? true : undefined}>
              {fs.map((s, j) => (
                <LSh key={`j${j}`} s={s} />
              ))}
            </g>
          ))}
          <rect x="40" y="486" width="110" height="2" fill={railBg} />
          <rect x="40" y="486" width={(110 * (step + 1)) / n} height="2" fill={railFg} />
          <text x="760" y="490" textAnchor="end" className="lv-m" fill={fg} fontSize="9" data-ws-counter>
            {`0${step + 1} / 0${n}`}
          </text>
        </g>
        <path d="M0 0V500" className="scan" data-live-scan />
      </g>
    </svg>
  );
}
