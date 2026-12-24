/**
 * strokeflow 的手势识别，按 gesture-core 的 direction.rs / recognizer.rs 移植：
 * 首段判 8 方向，之后只有上一段是斜向时才判 8 方向。
 */
export type Dir = "N" | "NE" | "E" | "SE" | "S" | "SW" | "W" | "NW";
export type Pt = { x: number; y: number };

const DIRS: Dir[] = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
export const ARROW: Record<Dir, string> = { N: "↑", NE: "↗", E: "→", SE: "↘", S: "↓", SW: "↙", W: "←", NW: "↖" };
const VEC: Record<Dir, [number, number]> = {
  N: [0, -1], NE: [1, -1], E: [1, 0], SE: [1, 1], S: [0, 1], SW: [-1, 1], W: [-1, 0], NW: [-1, -1],
};

function vector4(dx: number, dy: number): Dir {
  if (Math.abs(dx) > Math.abs(dy)) return dx > 0 ? "E" : "W";
  return dy > 0 ? "S" : "N";
}

/** 斜向扇区 50°、正向扇区 40° */
function vector8(dx: number, dy: number): Dir {
  const length = Math.hypot(dx, dy);
  if (!length) return "N";
  let angle = (Math.acos(Math.max(-1, Math.min(1, -dy / length))) * 180) / Math.PI;
  if (dx < 0) angle = 360 - angle;
  const quadrant = angle % 90;
  let index = Math.floor(angle / 45);
  const even = index % 2 === 0;
  if ((even && quadrant > 20) || (!even && quadrant > 70)) index += 1;
  return DIRS[index % 8];
}

function angleBetween(a: Pt, b: Pt) {
  const la = Math.hypot(a.x, a.y);
  const lb = Math.hypot(b.x, b.y);
  if (!la || !lb) return 0;
  return (Math.acos(Math.max(-1, Math.min(1, (a.x * b.x + a.y * b.y) / (la * lb)))) * 180) / Math.PI;
}

export class Recognizer {
  readonly dirs: Dir[] = [];
  private start?: Pt;
  private anchor?: Pt;
  private firstEnd?: Pt;
  private firstVector: Pt = { x: 0, y: 0 };

  constructor(private readonly minSegment: number) {}

  push(p: Pt) {
    if (!this.anchor) {
      this.anchor = this.start = p;
      return;
    }
    const dx = p.x - this.anchor.x;
    const dy = p.y - this.anchor.y;
    if (Math.hypot(dx, dy) <= this.minSegment) return;
    const dir = this.classify(dx, dy, p);
    if (this.dirs[this.dirs.length - 1] !== dir) this.dirs.push(dir);
    this.anchor = p;
  }

  private classify(dx: number, dy: number, p: Pt): Dir {
    if (this.dirs.length === 0) {
      this.firstVector = { x: dx, y: dy };
      this.firstEnd = p;
      return vector8(dx, dy);
    }
    const last = this.dirs[0];
    if (this.dirs.length > 1 || last.length === 1) return vector4(dx, dy);
    const dir = vector8(dx, dy);
    if (dir === last) {
      this.firstEnd = p;
      return dir;
    }
    const start = this.start!;
    const end = this.firstEnd!;
    if (angleBetween({ x: end.x - start.x, y: end.y - start.y }, { x: p.x - end.x, y: p.y - end.y }) < 36) return last;
    // 首段其实是直线，只是起手时看着像斜向
    this.dirs[0] = vector4(this.firstVector.x, this.firstVector.y);
    return vector4(dx, dy);
  }
}

/** 出厂默认手势库（defaults.rs）里右键、无修饰键的全局手势 */
const LIBRARY: [stroke: string, name: string, keys: string[]][] = [
  ["N", "复制", ["Ctrl", "C"]],
  ["S", "粘贴", ["Ctrl", "V"]],
  ["S E", "关闭", ["Ctrl", "W"]],
  ["NE", "最大化", []],
  ["W N E", "刷新", ["F5"]],
  ["S E N E S", "撤销", ["Ctrl", "Z"]],
  ["E S E", "切换任务", ["Alt", "Tab"]],
  ["N E S", "静音切换", []],
  ["N S", "网页搜索", []],
  ["S W", "退出", ["Alt", "F4"]],
  ["W E", "退格", ["Backspace"]],
  ["W E W E", "删除", ["Delete"]],
  ["SW", "最小化", []],
  ["NW", "开始", ["Win"]],
  ["SE", "切换到桌面", ["Win", "D"]],
  ["S E S", "回车", ["Enter"]],
  ["S E N E", "下一首", ["Ctrl", "Alt", "→"]],
  ["E S E S", "打开命令行", []],
  ["E", "前进", ["Alt", "→"]],
  ["W", "后退", ["Alt", "←"]],
  ["E N", "地址栏", ["Ctrl", "L"]],
  ["E S", "新标签", ["Ctrl", "T"]],
  ["W N", "行首", ["Home"]],
  ["W S", "行尾", ["End"]],
  ["N W", "上一个标签", ["Ctrl", "Shift", "Tab"]],
  ["N E", "下一个标签", ["Ctrl", "Tab"]],
  ["N E N", "窗口置顶", []],
];

export type Gesture = { dirs: Dir[]; name: string; keys: string[] };
export const GESTURES: Gesture[] = LIBRARY.map(([stroke, name, keys]) => ({
  dirs: stroke.split(" ") as Dir[],
  name,
  keys,
}));

export const lookup = (dirs: Dir[]) => GESTURES.find((g) => g.dirs.join() === dirs.join());

/** 卡片里那台小电脑能执行的动作 */
export type Act =
  | "tab+" | "tab-" | "newtab" | "close" | "max" | "min" | "paste" | "refresh"
  | "zoom+" | "zoom-" | "desk+" | "desk-"
  | "start" | "tasks" | "view" | "desk" | "control" | "taskmgr" | "volume";

/** 默认手势名 → 小电脑里的动作 */
export const ACTION_OF: Record<string, Act> = {
  复制: "paste",
  粘贴: "paste",
  关闭: "close",
  最大化: "max",
  最小化: "min",
  刷新: "refresh",
  "放大": "zoom+",
  "缩小": "zoom-",
  撤销: "paste",
  "下一个标签": "tab+",
  "上一个标签": "tab-",
  "新标签": "newtab",
  "切换任务": "tasks",
  开始: "start",
  "切换到桌面": "desk",
  "静音切换": "volume",
  窗口置顶: "max",
  "打开命令行": "control",
  "地址栏": "refresh",
  切换窗口: "tasks",
  退格: "tab-",
  下一首: "tab+",
  上一首: "tab-",
};

export type Trigger = "right" | "x1" | "corner" | "edge";

export type Sample = {
  id: string;
  name: string;
  keys: string[];
  dirs: Dir[];
  trigger: Trigger;
  /** 起手时按住的键：右键、侧键 1、中键 */
  button: "right" | "x1" | null;
  /** 右键画的同时滚动滚轮 */
  wheel?: "up" | "down";
  act: Act;
  /** 鼠标示意图上亮的键 */
  lit: ("right" | "left" | "x1" | "x2" | "mid" | "wheel")[];
  /** 触发角 / 摩擦边 */
  spot?: "lt" | "rt" | "lb" | "rb" | "left" | "right";
  tip: string;
};

export const SAMPLES: Sample[] = [
  { id: "tab", name: "新标签", keys: ["Ctrl", "T"], dirs: ["E", "S"], trigger: "right", button: "right", act: "newtab", lit: ["right"], tip: "右键 · 按住画 E S" },
  { id: "close", name: "关闭", keys: ["Ctrl", "W"], dirs: ["S", "E"], trigger: "right", button: "right", act: "close", lit: ["right"], tip: "右键 · 按住画 S E" },
  { id: "max", name: "最大化", keys: [], dirs: ["NE"], trigger: "right", button: "right", act: "max", lit: ["right"], tip: "右键 · 按住画 NE" },
  { id: "refresh", name: "刷新", keys: ["F5"], dirs: ["W", "N", "E"], trigger: "right", button: "right", act: "refresh", lit: ["right"], tip: "右键 · 按住画 W N E" },
  { id: "paste", name: "粘贴", keys: ["Ctrl", "V"], dirs: ["S"], trigger: "right", button: "right", act: "paste", lit: ["right"], tip: "右键 · 按住画 S" },
  { id: "zoom-in", name: "放大", keys: ["Ctrl", "+"], dirs: ["N"], wheel: "up", trigger: "right", button: "right", act: "zoom+", lit: ["right", "wheel"], tip: "右键 + 滚轮向上" },
  { id: "zoom-out", name: "缩小", keys: ["Ctrl", "−"], dirs: ["S"], wheel: "down", trigger: "right", button: "right", act: "zoom-", lit: ["right", "wheel"], tip: "右键 + 滚轮向下" },
  { id: "desk+", name: "下一个桌面", keys: ["Ctrl", "Win", "→"], dirs: ["E"], trigger: "x1", button: "x1", act: "desk+", lit: ["x1"], tip: "侧键 1 · 按住画 E" },
  { id: "desk-", name: "上一个桌面", keys: ["Ctrl", "Win", "←"], dirs: ["W"], trigger: "x1", button: "x1", act: "desk-", lit: ["x1"], tip: "侧键 1 · 按住画 W" },
  { id: "lt", name: "切换任务", keys: ["Alt", "Tab"], dirs: [], trigger: "corner", button: null, act: "tasks", lit: [], spot: "lt", tip: "鼠标甩到左上角" },
  { id: "rb", name: "显示桌面", keys: ["Win", "D"], dirs: [], trigger: "corner", button: null, act: "desk", lit: [], spot: "rb", tip: "鼠标甩到右下角" },
  { id: "edge", name: "控制面板", keys: [], dirs: [], trigger: "edge", button: null, act: "control", lit: [], spot: "left", tip: "贴着屏幕左边缘来回蹭" },
];

export const TRIGGERS: { id: Trigger; label: string }[] = [
  { id: "right", label: "右键" },
  { id: "x1", label: "侧键" },
  { id: "corner", label: "触发角" },
  { id: "edge", label: "摩擦边" },
];

/** 方向序列 → 折线，等比缩放后居中放进给定的框 */
export function strokePoints(dirs: Dir[], box: { x: number; y: number; w: number; h: number }): Pt[] {
  const pts: Pt[] = [{ x: 0, y: 0 }];
  for (const d of dirs) {
    const last = pts[pts.length - 1];
    pts.push({ x: last.x + VEC[d][0], y: last.y + VEC[d][1] });
  }
  const xs = pts.map((p) => p.x);
  const ys = pts.map((p) => p.y);
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const k = Math.min(x1 > x0 ? box.w / (x1 - x0) : Infinity, y1 > y0 ? box.h / (y1 - y0) : Infinity);
  return pts.map((p) => ({
    x: box.x + box.w / 2 + (p.x - (x0 + x1) / 2) * k,
    y: box.y + box.h / 2 + (p.y - (y0 + y1) / 2) * k,
  }));
}

/** 拐角带一点圆的折线，像手画出来的 */
export function strokePath(pts: Pt[], radius: number): string {
  if (pts.length < 2) return "";
  let d = `M${pts[0].x} ${pts[0].y}`;
  for (let i = 1; i < pts.length - 1; i++) {
    const [a, b, c] = [pts[i - 1], pts[i], pts[i + 1]];
    const la = Math.hypot(a.x - b.x, a.y - b.y);
    const lc = Math.hypot(c.x - b.x, c.y - b.y);
    const r = Math.min(radius, la / 2, lc / 2);
    d += `L${b.x + ((a.x - b.x) / la) * r} ${b.y + ((a.y - b.y) / la) * r}Q${b.x} ${b.y} ${b.x + ((c.x - b.x) / lc) * r} ${b.y + ((c.y - b.y) / lc) * r}`;
  }
  const end = pts[pts.length - 1];
  return d + `L${end.x} ${end.y}`;
}

/** 真实轨迹：相邻点取中点做平滑 */
export function trailPath(pts: Pt[]): string {
  if (pts.length < 2) return "";
  let d = `M${pts[0].x} ${pts[0].y}`;
  for (let i = 1; i < pts.length - 1; i++) {
    d += `Q${pts[i].x} ${pts[i].y} ${(pts[i].x + pts[i + 1].x) / 2} ${(pts[i].y + pts[i + 1].y) / 2}`;
  }
  const end = pts[pts.length - 1];
  return d + `L${end.x} ${end.y}`;
}
