"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";

/** 展品取自 design-museum 的真实词条：叫法、英文名、参数范围一致 */
const EXHIBITS = [
  {
    id: "glass",
    said: "磨砂玻璃",
    name: "毛玻璃",
    en: "Frosted Glass",
    param: "模糊半径",
    min: 0,
    max: 30,
    def: 12,
    unit: "px",
    prompt: (v: number) => `做一个毛玻璃面板：backdrop-filter: blur(${v}px)，底色 8% 白，1px 浅描边。`,
  },
  {
    id: "aurora",
    said: "光晕背景",
    name: "极光渐变",
    en: "Aurora Gradient",
    param: "模糊半径",
    min: 40,
    max: 120,
    def: 60,
    unit: "px",
    prompt: (v: number) => `做一个极光渐变背景：深色底放 4 团光斑，blur(${v}px)，screen 混合，缓慢漂移。`,
  },
  {
    id: "spring",
    said: "回弹",
    name: "弹簧动画",
    en: "Spring Physics",
    param: "阻尼",
    min: 4,
    max: 60,
    def: 9,
    unit: "",
    prompt: (v: number) => `给元素做弹簧动画：stiffness 260、damping ${v}、mass 1，只动 transform。`,
  },
  {
    id: "spot",
    said: "聚光灯",
    name: "光晕聚光",
    en: "Spotlight Glow",
    param: "光斑半径",
    min: 80,
    max: 360,
    def: 220,
    unit: "px",
    prompt: (v: number) => `做聚光效果：半径 ${v}px 的径向光斑跟随指针，移出后回到中间。`,
  },
];

const STIFFNESS = 260;

export function MuseumCard({ active }: { active: boolean }) {
  const stageRef = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  const [values, setValues] = useState(() => EXHIBITS.map((e) => e.def));
  const [note, setNote] = useState("复制");
  const ex = EXHIBITS[index];
  const value = values[index];
  const damping = useRef(EXHIBITS[2].def);

  /* 玻璃和光斑跟着指针走；指针不在时自己慢慢巡游 */
  useEffect(() => {
    const el = stageRef.current;
    if (!el || !active || (ex.id !== "glass" && ex.id !== "spot")) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let pointer: { x: number; y: number } | null = null;
    let x = 0.62;
    let y = 0.5;
    let raf = 0;
    let frame = 0;
    // 尺寸缓存起来：每帧写 --x/--y 后再读 clientWidth 会逼浏览器同步重算样式
    let w = el.clientWidth;
    let h = el.clientHeight;
    let px = -1;
    let py = -1;
    const ro = new ResizeObserver(([entry]) => {
      w = entry.contentRect.width;
      h = entry.contentRect.height;
    });
    ro.observe(el);
    const onMove = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      pointer = { x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height };
    };
    const onLeave = () => {
      pointer = null;
    };
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      frame += 1;
      // 没人碰时是缓慢巡游，隔一帧算一次就够（约 30fps），减少毛玻璃区域的重复重绘
      if (!pointer && frame % 2) return;
      const tx = pointer?.x ?? 0.5 + Math.sin(now / 1900) * 0.3;
      const ty = pointer?.y ?? 0.5 + Math.cos(now / 2600) * 0.1;
      const k = pointer ? 0.16 : 0.06;
      x += (tx - x) * k;
      y += (ty - y) * k;
      const nx = Math.round(x * w * 10) / 10;
      const ny = Math.round(y * h * 10) / 10;
      if (nx === px && ny === py) return;
      px = nx;
      py = ny;
      el.style.setProperty("--x", `${nx}px`);
      el.style.setProperty("--y", `${ny}px`);
    };
    raf = requestAnimationFrame(tick);
    el.addEventListener("pointermove", onMove);
    el.addEventListener("pointerleave", onLeave);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerleave", onLeave);
    };
  }, [active, ex.id]);

  /* 四个字各挂一根弹簧：隔几秒落一次，指针碰到会被弹开 */
  useEffect(() => {
    const el = stageRef.current;
    if (!el || !active || ex.id !== "spring") return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const chars = [...el.querySelectorAll<HTMLElement>("[data-ch]")];
    const body = chars.map(() => ({ p: 0, v: 0, wait: 0 }));
    const drop = () => body.forEach((b, i) => Object.assign(b, { p: -1, v: 0, wait: i * 0.09 }));
    let raf = 0;
    let wake = 0;
    // 都停稳后就不再逐帧跑 rAF，等下一次掉落再醒来
    let running = false;
    let last = performance.now();
    let since = 0;
    const settled = () => body.every((b) => b.wait <= 0 && Math.abs(b.p) < 0.001 && Math.abs(b.v) < 0.001);
    const tick = (now: number) => {
      const dt = Math.min((now - last) / 1000, 1 / 30);
      last = now;
      since += dt;
      if (since > 4) {
        since = 0;
        drop();
      }
      body.forEach((b, i) => {
        if (b.wait > 0) b.wait -= dt;
        else {
          for (let s = 0; s < 4; s++) {
            b.v += (-STIFFNESS * b.p - damping.current * b.v) * (dt / 4);
            b.p += b.v * (dt / 4);
          }
        }
        chars[i].style.transform = `translateY(${(b.p * 60).toFixed(2)}%)`;
      });
      if (settled()) {
        body.forEach((_, i) => (chars[i].style.transform = ""));
        running = false;
        wake = window.setTimeout(() => {
          since = 0;
          drop();
          start();
        }, 4000);
        return;
      }
      raf = requestAnimationFrame(tick);
    };
    const start = () => {
      if (running) return;
      running = true;
      window.clearTimeout(wake);
      last = performance.now();
      raf = requestAnimationFrame(tick);
    };
    const kick = (e: PointerEvent) => {
      const i = chars.indexOf(e.target as HTMLElement);
      if (i < 0) return;
      body[i].v -= 9;
      since = 0;
      start();
    };
    const replay = () => {
      since = 0;
      drop();
      start();
    };
    drop();
    start();
    el.addEventListener("pointerover", kick);
    el.addEventListener("click", replay);
    el.addEventListener("exhibit:replay", replay);
    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(wake);
      el.removeEventListener("pointerover", kick);
      el.removeEventListener("click", replay);
      el.removeEventListener("exhibit:replay", replay);
    };
  }, [active, ex.id]);

  const change = (v: number) => {
    setValues((prev) => prev.map((p, i) => (i === index ? v : p)));
    if (ex.id === "spring") {
      damping.current = v;
      stageRef.current?.dispatchEvent(new Event("exhibit:replay"));
    }
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(ex.prompt(value));
      setNote("已复制");
    } catch {
      setNote("复制失败");
    }
    window.setTimeout(() => setNote("复制"), 1400);
  };

  return (
    <div className="wm" data-fx={ex.id} data-paused={active ? undefined : true}>
      <div
        className="wm__stage"
        ref={stageRef}
        style={{ "--v": `${value}px`, "--n": ex.name.length } as CSSProperties}
      >
        {ex.id === "aurora" && (
          <div className="wm__blobs" aria-hidden="true">
            <i /><i /><i /><i />
          </div>
        )}
        <p className="wm__said" data-wire>
          你说的「{ex.said}」，叫
        </p>
        <p className="wm__name" data-wire="名字" key={ex.id}>
          {ex.id === "spring" ? (
            <>
              <span className="sr-only">{ex.name}</span>
              {[...ex.name].map((c, i) => (
                <span key={i} data-ch aria-hidden="true">
                  {c}
                </span>
              ))}
            </>
          ) : (
            ex.name
          )}
        </p>
        {ex.id === "spot" && (
          <p className="wm__name wm__name--lit" aria-hidden="true">
            {ex.name}
          </p>
        )}
        <p className="wm__en">{ex.en}</p>
        {ex.id === "glass" && <i className="wm__pane" aria-hidden="true" />}
      </div>

      <div className="wm__desk">
        <div className="wm__tabs" data-wire="展品">
          {EXHIBITS.map((e, i) => (
            <button key={e.id} type="button" aria-pressed={i === index} onClick={() => setIndex(i)}>
              {e.name}
            </button>
          ))}
        </div>
        <label className="wm__param" data-wire="参数">
          <span>
            {ex.param}
            <b>
              {value}
              {ex.unit}
            </b>
          </span>
          <input
            type="range"
            min={ex.min}
            max={ex.max}
            value={value}
            data-cursor="拖动"
            style={{ "--fill": `${((value - ex.min) / (ex.max - ex.min)) * 100}%` } as CSSProperties}
            onChange={(e) => change(Number(e.target.value))}
          />
        </label>
        <div className="wm__prompt" data-wire="提示词">
          <p>{ex.prompt(value)}</p>
          <button type="button" onClick={() => void copy()} aria-live="polite">
            {note}
          </button>
        </div>
      </div>
    </div>
  );
}
