"use client";

import { useEffect } from "react";
import gsap from "gsap";
import { Monogram } from "./monogram";

/**
 * 页面切换遮罩：移植参考站 chunks/transition.*.js 的 cover()/reveal()。
 * 盖住 → 换内容 → 揭开：列栅格升起、引导线画出、monogram 描线、计数 0→100%。
 * 本站是单页站，没有路由切换，所以由导航点击触发（见 motion.tsx 的 hash 拦截）。
 */
const GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789/·×";

function scramble(el: HTMLElement, text: string, duration: number) {
  const state = { p: 0 };
  el.textContent = "";
  return gsap.to(state, {
    p: 1,
    duration,
    ease: "none",
    onUpdate() {
      const n = Math.floor(state.p * text.length);
      let s = text.slice(0, n);
      for (let i = n; i < Math.min(text.length, n + 3); i++) {
        s += text[i] === " " ? " " : GLYPHS[(Math.random() * GLYPHS.length) | 0];
      }
      el.textContent = s;
    },
    onComplete() {
      el.textContent = text;
    },
  });
}

type PtApi = {
  cover: (to: string) => Promise<void>;
  reveal: () => Promise<void>;
  /** 强制复位到「隐藏」初始态（浏览器还原页面时用） */
  reset: () => void;
};

let api: PtApi | null = null;

/** 博客域名：这些链接走遮罩后同标签跳转 */
const BLOG_HOST = "blog.for-people.cn";

export function isBlogLink(href: string): boolean {
  try {
    return new URL(href, location.href).hostname === BLOG_HOST;
  } catch {
    return false;
  }
}

export function PageTransition() {
  useEffect(() => {
    const layer = document.querySelector<HTMLElement>(".pt");
    if (!layer) return;
    const all = <T extends Element>(sel: string) => [...layer.querySelectorAll<T>(sel)];
    const cols = all<HTMLElement>(".pt__cols span");
    const meta = all<HTMLElement>(".pt__meta");
    const stage = layer.querySelector<HTMLElement>(".pt__stage");
    const guidesH = all<HTMLElement>(".pt__guide--h");
    const guidesV = all<HTMLElement>(".pt__guide--v");
    const box = layer.querySelector<HTMLElement>(".pt__box");
    const label = layer.querySelector<HTMLElement>(".pt__label");
    const paths = all<SVGPathElement>(".pt__mark path");
    const dot = layer.querySelector<SVGCircleElement>(".pt__mark circle");
    const to = layer.querySelector<HTMLElement>(".pt__to");
    const count = layer.querySelector<HTMLElement>(".pt__count");
    if (!stage || !box || !label || !dot || !to || !count) return;

    let tl: gsap.core.Timeline | null = null;

    const cover = (toText: string) =>
      new Promise<void>((resolve) => {
        tl?.kill();
        gsap.set(layer, { visibility: "visible", clipPath: "inset(100% 0% 0% 0%)" });
        gsap.set(stage, { yPercent: 0, opacity: 1 });
        gsap.set(cols, { scaleY: 0, transformOrigin: "50% 100%" });
        gsap.set(meta, { opacity: 0 });
        gsap.set(guidesH, { scaleX: 0, transformOrigin: "0% 50%" });
        gsap.set(guidesV, { scaleY: 0, transformOrigin: "50% 0%" });
        gsap.set(box, { opacity: 0 });
        gsap.set(paths, { strokeDashoffset: 1 });
        gsap.set(dot, { scale: 0, transformOrigin: "50% 50%" });
        label.textContent = "";
        to.textContent = "";
        count.textContent = "0%";
        const c = { n: 0 };
        tl = gsap
          .timeline({ onComplete: () => resolve() })
          .to(layer, { clipPath: "inset(0% 0% 0% 0%)", duration: 0.6, ease: "power4.inOut" })
          .to(cols, { scaleY: 1, duration: 0.7, ease: "expo.inOut", stagger: 0.025 }, 0.1)
          .to(meta, { opacity: 1, duration: 0.3 }, 0.35)
          .add(scramble(to, toText, 0.45), 0.4)
          .to(c, { n: 100, duration: 0.75, ease: "power2.inOut", onUpdate: () => { count.textContent = Math.round(c.n) + "%"; } }, 0.35)
          .to(guidesH, { scaleX: 1, duration: 0.6, ease: "expo.inOut", stagger: 0.05 }, 0.3)
          .to(guidesV, { scaleY: 1, duration: 0.6, ease: "expo.inOut", stagger: 0.05 }, 0.36)
          .to(box, { opacity: 1, duration: 0.25 }, 0.55)
          .add(scramble(label, label.dataset.text ?? "", 0.35), 0.55)
          .to(paths, { strokeDashoffset: 0, duration: 0.55, ease: "power2.inOut", stagger: 0.08 }, 0.45)
          .to(dot, { scale: 1, duration: 0.3, ease: "back.out(3)" }, 0.9);
      });

    const reveal = () =>
      new Promise<void>((resolve) => {
        if (getComputedStyle(layer).visibility === "hidden") return resolve();
        tl = gsap
          .timeline({ onComplete: () => { gsap.set(layer, { visibility: "hidden" }); resolve(); } })
          .to(guidesH, { scaleX: 0, transformOrigin: "100% 50%", duration: 0.45, ease: "expo.in" }, 0)
          .to(guidesV, { scaleY: 0, transformOrigin: "50% 100%", duration: 0.45, ease: "expo.in" }, 0)
          .to([box, ...meta], { opacity: 0, duration: 0.2 }, 0.1)
          .to(stage, { yPercent: -60, opacity: 0, duration: 0.6, ease: "power3.in" }, 0.1)
          .to(layer, { clipPath: "inset(0% 0% 100% 0%)", duration: 0.8, ease: "power4.inOut" }, 0.2);
      });

    /** 复位：遮罩回到隐藏初始态（清掉所有内联动画状态） */
    const reset = () => {
      tl?.kill();
      gsap.set(layer, { visibility: "hidden", clipPath: "inset(100% 0% 0% 0%)" });
      gsap.set(stage, { yPercent: 0, opacity: 1 });
      gsap.set(cols, { scaleY: 0, transformOrigin: "50% 100%" });
      gsap.set(meta, { opacity: 0 });
      gsap.set([box, ...guidesH, ...guidesV], { opacity: 1 });
      gsap.set(paths, { strokeDashoffset: 0 });
      gsap.set(dot, { scale: 1, transformOrigin: "50% 50%" });
    };

    api = { cover, reveal, reset };

    // 从博客点浏览器返回：页面由浏览器直接还原（bfcache），
    // 遮罩会停在盖住的状态 → 复位，保证页面不被盖死。
    const onPageShow = (e: PageTransitionEvent) => {
      if (e.persisted) reset();
    };
    window.addEventListener("pageshow", onPageShow);
    return () => {
      window.removeEventListener("pageshow", onPageShow);
      api = null;
    };
  }, []);

  return (
    <div className="pt" aria-hidden="true">
      <div className="pt__cols grid-12">
        {Array.from({ length: 12 }, (_, i) => (
          <span key={i} />
        ))}
      </div>
      <div className="pt__meta note">
        <span>Plotting <span className="pt__to" /></span>
        <span>rev. 2026</span>
      </div>
      <div className="pt__stage">
        <span className="pt__guide pt__guide--h" style={{ top: 0 }} />
        <span className="pt__guide pt__guide--h" style={{ bottom: 0 }} />
        <span className="pt__guide pt__guide--v" style={{ left: 0 }} />
        <span className="pt__guide pt__guide--v" style={{ right: 0 }} />
        <div className="pt__box">
          <span className="pt__label note" data-text="PO · 68×40" />
        </div>
        <Monogram className="monogram pt__mark" dotClassName="pt__dot" />
      </div>
      <div className="pt__meta note">
        <span>人民公仆 · AI 应用工程</span>
        <span className="pt__count">0%</span>
      </div>
    </div>
  );
}

/**
 * 外链跳转：盖住 → 计数推进 → 在当前标签跳走。
 * 不揭开（页面即将离开）。若跳转被取消（用户立刻按返回），
 * 页面会留在原地 → 这时把遮罩揭开，别把页面盖死。
 */
export async function playExternalTransition(url: string, to: string) {
  if (!api) {
    location.href = url;
    return;
  }
  let left = false;
  const onLeave = () => { left = true; };
  window.addEventListener("pagehide", onLeave, { once: true });
  await api.cover(to);
  location.href = url;
  setTimeout(() => {
    window.removeEventListener("pagehide", onLeave);
    if (!left) void api?.reveal();
  }, 1500);
}

/** 触发一次页面切换：盖住 → 换内容 → 揭开。 */
export async function playTransition(swap: () => void, to: string) {
  if (!api) {
    swap();
    return;
  }
  await api.cover(to);
  swap();
  await api.reveal();
}