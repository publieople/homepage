"use client";

import { useEffect, useRef, useState, type CSSProperties, type PointerEvent } from "react";
import { ACTION_OF, ARROW, GESTURES, Recognizer, SAMPLES, TRIGGERS, strokePath, strokePoints, trailPath, type Act, type Dir, type Pt, type Sample } from "./gesture";
import { DESK, Desktop, runAct, type Desk } from "./strokeflow-desk";

const FIRST = SAMPLES.filter((s) => s.trigger === "right");
const STEP_MS = 2600;
const FIRE_MS = 1050;
const IDLE_MS = 6000;
const CORNER = 26;
const EDGE = 22;

type Trail = { id: number; d: string; dirs: Dir[]; auto: boolean; sample?: Sample };

/** 鼠标示意图：右键 / 中键 / 侧键 1、2 和滚轮，按下的那个亮 */
function Mouse({ lit }: { lit: Sample["lit"] }) {
  const on = (k: Sample["lit"][number]) => (lit.includes(k) ? true : undefined);
  return (
    <svg className="wd-mouse" viewBox="0 0 82 118" aria-hidden="true">
      <path className="wd-mouse__base" d="M41 5C64 5 76 24 76 51c0 34-13 62-35 62S6 85 6 51C6 24 18 5 41 5Z" />
      <path className="wd-mouse__key" data-on={on("left")} d="M41 5C22 5 11 20 8 43h33Z" />
      <path className="wd-mouse__key" data-on={on("right")} d="M41 5c19 0 30 15 33 38H41Z" />
      <rect className="wd-mouse__mid" data-on={on("mid")} x="36" y="14" width="10" height="22" rx="5" />
      <rect className="wd-mouse__wheel" data-on={on("wheel")} x="38" y="18" width="6" height="14" rx="3" />
      <path className="wd-mouse__key" data-on={on("x1")} d="M8 55c-2 5-3 10-3 15h9c0-5 1-10 3-15Z" transform="translate(-10 6)" />
      <path className="wd-mouse__key" data-on={on("x2")} d="M8 55c-2 5-3 10-3 15h9c0-5 1-10 3-15Z" transform="translate(-10 27)" />
      <text x="-3" y="81" data-on={on("x1")}>1</text>
      <text x="-3" y="102" data-on={on("x2")}>2</text>
    </svg>
  );
}

/** 用户画了示例之外、但默认手势库认得的手势 */
function drawnFrom(d: { id: string; dirs: Dir[] }): Sample | undefined {
  if (!d.id.startsWith("g:")) return undefined;
  const g = GESTURES.find((v) => v.dirs.join(" ") === d.dirs.join(" "));
  const act = g && ACTION_OF[g.name];
  return g && act ? { id: d.id, name: g.name, keys: g.keys, dirs: d.dirs, trigger: "right", button: "right", act, lit: ["right"], tip: "右键 · 按住画 " + d.dirs.join(" ") } : undefined;
}

export function StrokeflowCard({ active }: { active: boolean }) {
  const padRef = useRef<HTMLDivElement>(null);
  const [desk, setDesk] = useState<Desk>(DESK);
  const [trail, setTrail] = useState<Trail | null>(null);
  const [hold, setHold] = useState<Sample["lit"]>([]);
  const [corner, setCorner] = useState<Sample["spot"]>();
  const [step, setStep] = useState(0);
  const [tour, setTour] = useState(0);
  const [drawn, setDrawn] = useState<{ id: string; dirs: Dir[]; miss: boolean } | null>(null);

  const deskRef = useRef(desk);
  const stepRef = useRef(-1);
  const touchedAt = useRef(-Infinity);
  const live = useRef<{ pts: Pt[]; rec: Recognizer; kind: "right" | "x1" | "wheel"; last: Pt } | null>(null);
  const edge = useRef<{ near: boolean; pos: number; dir: number; rev: number; at: number; triggered?: number }>({ near: false, pos: 0, dir: 0, rev: 0, at: -Infinity });
  const seq = useRef(0);
  const uid = useRef(0);
  const timer = useRef(0);

  const fire = (act: Act, sample: Sample) => {
    deskRef.current = runAct(deskRef.current, act);
    setDesk(deskRef.current);
    setDrawn({ id: sample.id, dirs: sample.dirs, miss: false });
    setCorner(undefined);
  };

  /* 没人动手时，按类别轮着演示：右键 → 侧键 → 触发角 → 摩擦边 */
  useEffect(() => {
    if (!active) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let i = stepRef.current === -1 ? 0 : stepRef.current;
    const run = () => {
      if (live.current || performance.now() - touchedAt.current < IDLE_MS) return;
      i = (i + 1) % SAMPLES.length;
      setStep((v) => (v === i ? v + 1 : v));
      stepRef.current = i;
      const s = SAMPLES[i];
      setDesk(DESK);
      deskRef.current = DESK;
      setDrawn(null);
      setCorner(undefined);
      if (s.dirs.length) {
        const el = padRef.current;
        if (!el) return;
        const r = el.clientWidth;
        const h = el.clientHeight;
        const pts = strokePoints(s.dirs, { x: r * 0.36, y: h * 0.24, w: r * 0.3, h: h * 0.34 });
        setTrail({ id: ++seq.current, d: strokePath(pts, r * 0.03), dirs: s.dirs, auto: true, sample: s });
      } else {
        setTrail(null);
        setCorner(s.spot);
      }
      timer.current = window.setTimeout(() => fire(s.act, s), FIRE_MS);
    };
    timer.current = window.setTimeout(run, 900);
    return () => window.clearTimeout(timer.current);
  }, [active, tour]);

  const finish = (kind: "right" | "x1" | "wheel", dirs: Dir[], auto: boolean) => {
    const key = dirs.join(" ");
    let match = SAMPLES.find((s) => s.trigger === (kind === "wheel" ? "right" : kind) && s.dirs.join(" ") === key && (kind === "wheel" ? !!s.wheel : !s.wheel));
    let act: Act | undefined = match?.act;
    if (!match && kind !== "wheel") {
      // 示例里没列出的手势：查默认手势库，能执行的就执行
      const g = GESTURES.find((v) => v.dirs.join(" ") === key);
      act = g && ACTION_OF[g.name];
      if (g && act) match = { id: "g:" + g.name, name: g.name, keys: g.keys, dirs, trigger: kind, button: kind, act, lit: kind === "x1" ? ["x1"] : ["right"], tip: (kind === "x1" ? "侧键 1" : "右键") + " · 按住画 " + key };
    }
    setDrawn({ id: match?.id ?? "miss", dirs, miss: !match });
    if (match && act) fire(act, match);
    if (!auto) touchedAt.current = performance.now();
  };

  const start = (kind: "right" | "x1" | "wheel", p: Pt) => {
    const el = padRef.current;
    if (!el) return;
    live.current = { pts: [p], rec: new Recognizer(Math.max(16, el.clientWidth * 0.05)), kind, last: p };
    setTrail({ id: ++seq.current, d: "", dirs: [], auto: false });
  };
  const extend = (p: Pt) => {
    const cur = live.current;
    if (!cur) return;
    if (Math.hypot(p.x - cur.last.x, p.y - cur.last.y) < 3) return;
    cur.last = p;
    cur.pts.push(p);
    cur.rec.push(p);
    setTrail({ id: seq.current, d: trailPath(cur.pts), dirs: [...cur.rec.dirs], auto: false });
    setHold(cur.kind === "right" ? ["right"] : cur.kind === "x1" ? ["x1"] : ["right", "wheel"]);
  };
  const release = () => {
    const cur = live.current;
    if (!cur) return;
    live.current = null;
    setHold([]);
    touchedAt.current = performance.now();
    const dirs = [...cur.rec.dirs];
    if (cur.kind === "right" && !dirs.length) {
      // 只按了一下右键，没画
      setTrail(null);
      setDrawn({ id: "none", dirs: [], miss: false });
      return;
    }
    finish(cur.kind, dirs, false);
  };

  const point = (e: { clientX: number; clientY: number }): Pt => {
    const r = padRef.current!.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };

  /* 侧键 1（浏览器后退键）与滚轮：原生监听，才能拦住浏览器自己的行为 */
  useEffect(() => {
    const el = padRef.current;
    if (!el) return;
    const isSide = (e: MouseEvent) => e.button === 3 || e.button === 4;
    const onDown = (e: MouseEvent) => {
      if (!isSide(e)) return;
      if (e.button === 4) {
        e.preventDefault();
        touchedAt.current = performance.now();
        start("x1", point(e));
      }
    };
    const onUp = (e: MouseEvent) => {
      if (!isSide(e)) return;
      const cur = live.current;
      if (cur?.kind !== "x1") return;
      e.preventDefault();
      extend(point(e));
      release();
    };
    const onWheel = (e: WheelEvent) => {
      const r = el.getBoundingClientRect();
      const x = e.clientX - r.left;
      const y = e.clientY - r.top;
      if (x < 0 || y < 0 || x > r.width || y > r.height) return;
      e.preventDefault();
      touchedAt.current = performance.now();
      const dir: Dir = (Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY < 0 : e.deltaX > 0) ? "N" : "S";
      const id = ++uid.current;
      setTrail({ id: ++seq.current, d: "", dirs: [dir], auto: false });
      setHold(["right", "wheel"]);
      window.setTimeout(() => {
        if (uid.current === id) setTrail(null);
        if (uid.current === id) setHold([]);
      }, 520);
      finish("wheel", [dir], false);
    };
    el.addEventListener("mousedown", onDown);
    el.addEventListener("mouseup", onUp);
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => {
      el.removeEventListener("mousedown", onDown);
      el.removeEventListener("mouseup", onUp);
      el.removeEventListener("wheel", onWheel);
    };
  });

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === "mouse" && e.button !== 0 && e.button !== 2) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    touchedAt.current = performance.now();
    setCorner(undefined);
    const kind = "right" as const;
    start(kind, point(e));
  };
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const p = point(e);
    if (live.current) {
      extend(p);
      return;
    }
    // 没按键：试试触发角与摩擦边
    const el = padRef.current!;
    const w = el.clientWidth;
    const h = el.clientHeight;
    const hot = (x: boolean, y: boolean) => (x ? (y ? ("lt" as const) : ("lb" as const)) : y ? ("rt" as const) : ("rb" as const));
    const xHot = p.x < CORNER || p.x > w - CORNER;
    const yHot = p.y < CORNER || p.y > h - CORNER;
    const spot = xHot && yHot ? hot(p.x < CORNER, p.y < CORNER) : undefined;
    if (spot && spot !== corner) {
      const s = SAMPLES.find((v) => v.spot === spot);
      if (s) {
        touchedAt.current = performance.now();
        setTrail(null);
        setCorner(spot);
        fire(s.act, s);
      }
    } else if (!spot && corner) {
      setCorner(undefined);
    }
    // 摩擦边：贴边来回蹭
    const e2 = edge.current;
    const near = p.x < EDGE && p.y > CORNER && p.y < h - CORNER;
    if (!near) {
      e2.near = false;
      e2.rev = 0;
      return;
    }
    const now = performance.now();
    if (!e2.near) {
      e2.near = true;
      e2.pos = p.y;
      e2.dir = 0;
      e2.rev = 0;
      return;
    }
    const d = p.y - e2.pos;
    if (Math.abs(d) < 14) return;
    const dir = Math.sign(d);
    e2.pos = p.y;
    if (e2.dir && dir !== e2.dir && now - e2.at < 700) e2.rev += 1;
    e2.dir = dir;
    e2.at = now;
    if (e2.rev >= 2 && now - (e2.triggered ?? -Infinity) > 1800) {
      e2.triggered = now;
      e2.rev = 0;
      const s = SAMPLES.find((v) => v.trigger === "edge")!;
      touchedAt.current = now;
      setCorner("left");
      fire(s.act, s);
    }
  };

  const activeTrail = trail && trail.d && trail.dirs.length ? trail : null;
  const cur = SAMPLES.find((s) => s.trigger === "edge" && corner === "left") ?? SAMPLES.find((v) => v.spot === corner);
  const hit = drawn && drawn.id !== "none" && drawn.id !== "miss" ? SAMPLES.find((s) => s.id === drawn.id) ?? drawnFrom(drawn) : undefined;
  const lit: Sample["lit"] = hold.length ? hold : cur ? cur.lit : hit ? hit.lit : [];
  const dirs = activeTrail ? activeTrail.dirs : drawn?.dirs ?? [];

  return (
    <div className="wg" data-paused={active ? undefined : true} data-trigger={hit?.trigger ?? cur?.trigger}>
      <div className="wg__screen">
        <div
          className="wg__pad"
          ref={padRef}
          data-cursor="按住画一笔"
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={release}
          onPointerCancel={release}
          onContextMenu={(e) => e.preventDefault()}
        >
          <p className="wg__tip" data-wire>
            {hit?.tip ?? cur?.tip ?? "右键按住画一笔，滚轮、侧键、屏幕边角也能用"}
          </p>
          <div className="wg__view" data-wire="桌面">
            <Desktop desk={desk} />
          </div>
          <svg className="wg__trail" aria-hidden="true" data-wire="轨迹">
            {activeTrail && (
              <g key={activeTrail.id} className={activeTrail.auto ? "is-auto" : undefined}>
                <path d={activeTrail.d} pathLength={1} className="wg__edge" />
                <path d={activeTrail.d} pathLength={1} className="wg__core" />
              </g>
            )}
          </svg>
          {activeTrail?.auto && (
            <i
              className="wg__pen"
              key={activeTrail.id}
              style={{ "--d": `path("${activeTrail.d}")` } as CSSProperties}
              aria-hidden="true"
            />
          )}
          {cur?.spot && (
            <i
              className="wg__pen wg__pen--spot"
              key={`${cur.id}-${tour}`}
              data-spot={cur.spot}
              aria-hidden="true"
            />
          )}
          <i className="wg__hot wg__hot--lt" data-on={corner === "lt" || undefined} aria-hidden="true" />
          <i className="wg__hot wg__hot--rt" data-on={corner === "rt" || undefined} aria-hidden="true" />
          <i className="wg__hot wg__hot--lb" data-on={corner === "lb" || undefined} aria-hidden="true" />
          <i className="wg__hot wg__hot--rb" data-on={corner === "rb" || undefined} aria-hidden="true" />
          <i className="wg__hot wg__hot--left" data-on={corner === "left" || undefined} aria-hidden="true" />
        </div>
        <div className="wg__hit" key={hit ? `${drawn?.dirs.join()}${hit.id}` : drawn?.miss ? "miss" : "idle"} data-auto={activeTrail?.auto || undefined}>
          <div className="wg__read">
            <p className="wg__dirs">
              {dirs.length ? dirs.map((d) => ARROW[d]).join(" ") : hit?.trigger === "corner" || hit?.trigger === "edge" ? "◉" : "·"}
            </p>
            <p className="wg__name" data-wire="动作" data-miss={drawn?.miss || !hit ? true : undefined} data-soft={!hit && !drawn?.miss ? true : undefined}>
              {hit?.name ?? (drawn?.miss ? "没有这个手势" : hold.length ? "……" : "等你画一笔")}
            </p>
            <p className="wg__keys">
              {hit?.keys.map((k) => (
                <kbd key={k}>{k}</kbd>
              ))}
              {hit && !hit.keys.length && <span>窗口操作</span>}
            </p>
          </div>
          <Mouse lit={lit} />
        </div>
      </div>
      <div className="wg__foot">
        <div className="wg__tabs">
          {TRIGGERS.map((t) => (
            <button
              key={t.id}
              type="button"
              aria-pressed={hit?.trigger === t.id || (t.id === "corner" && cur?.trigger === "corner") || (t.id === "edge" && cur?.trigger === "edge")}
              onClick={() => {
                const s = SAMPLES.find((v) => v.trigger === t.id);
                if (!s) return;
                touchedAt.current = performance.now();
                window.clearTimeout(timer.current);
                seq.current += 1;
                setDesk(DESK);
                deskRef.current = DESK;
                setCorner(undefined);
                if (s.trigger === "corner" || s.trigger === "edge") {
                  setTrail(null);
                  setDrawn(null);
                  setCorner(s.spot);
                  timer.current = window.setTimeout(() => fire(s.act, s), 700);
                } else {
                  const el = padRef.current!;
                  const w = el.clientWidth;
                  const h = el.clientHeight;
                  const pts = strokePoints(s.dirs, { x: w * 0.36, y: h * 0.24, w: w * 0.3, h: h * 0.34 });
                  setDrawn(null);
                  setTrail({ id: ++seq.current, d: strokePath(pts, w * 0.03), dirs: s.dirs, auto: true });
                  timer.current = window.setTimeout(() => {
                    setTrail(null);
                    fire(s.act, s);
                  }, 900);
                }
                setTour((v) => v + 1);
              }}
            >
              {t.label}
            </button>
          ))}
        </div>
        <div className="wg__samples">
          {FIRST.map((g, i) => {
            const pts = strokePoints(g.dirs, { x: 9, y: 9, w: 22, h: 22 });
            return (
              <button
                key={g.id}
                type="button"
                aria-pressed={hit?.id === g.id}
                onClick={() => {
                  touchedAt.current = performance.now();
                  window.clearTimeout(timer.current);
                  seq.current += 1;
                  setDesk(DESK);
                  deskRef.current = DESK;
                  setCorner(undefined);
                  setDrawn(null);
                  const el = padRef.current!;
                  const w = el.clientWidth;
                  const h = el.clientHeight;
                  const p = strokePoints(g.dirs, { x: w * 0.36, y: h * 0.24, w: w * 0.3, h: h * 0.34 });
                  setTrail({ id: seq.current, d: strokePath(p, w * 0.03), dirs: g.dirs, auto: true });
                  timer.current = window.setTimeout(() => {
                    setTrail(null);
                    fire(g.act, g);
                  }, 900);
                  setStep(i);
                  stepRef.current = i;
                }}
              >
                <svg viewBox="0 0 40 40" aria-hidden="true">
                  <path d={strokePath(pts, 4)} />
                  <circle cx={pts[0].x} cy={pts[0].y} r="3.4" />
                </svg>
                {g.name}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
