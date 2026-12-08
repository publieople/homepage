"use client";

import { useEffect } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import Lenis from "lenis";
import { playTransition, playExternalTransition, isBlogLink } from "./transition";

gsap.registerPlugin(ScrollTrigger, SplitText);

const EXPO_OUT = "expo.out";
const POWER4_INOUT = "power4.inOut";


/** 把中文文案切成"词"（span.gen-word），标点跟随前一段 */
function splitChinese(el: HTMLElement): HTMLElement[] {
  const text = el.textContent ?? "";
  el.textContent = "";
  const out: HTMLElement[] = [];
  // 先按中文标点断句
  const chunks = text.match(/[^，。；：！？、]+[，。；：！？、]*/g) ?? [text];
  for (const chunk of chunks) {
    // 长句再按长度切片，太长会失去逐词浮现的节奏
    const pieces = chunk.length > 8 ? chunk.match(/.{1,5}/g) ?? [chunk] : [chunk];
    for (const piece of pieces) {
      const span = document.createElement("span");
      span.className = "gen-word";
      span.textContent = piece;
      el.appendChild(span);
      out.push(span);
    }
  }
  return out;
}
/** 文本乱码（scramble）——参考站用于蓝图层标签与路由标题 */
const GLYPHS = "01<>/_#*+=-xyz";
function scramble(el: HTMLElement, text: string, duration = 0.5) {
  const state = { p: 0 };
  el.textContent = "";
  return gsap.to(state, {
    p: 1,
    duration,
    ease: "none",
    onUpdate: () => {
      const n = Math.floor(state.p * text.length);
      const tail = Array.from(
        { length: Math.min(4, text.length - n) },
        () => GLYPHS[Math.random() * 14 | 0],
      ).join("");
      el.textContent = text.slice(0, n) + tail;
    },
    onComplete: () => {
      el.textContent = text;
    },
  });
}

/**
 * 蓝图层：给 hero 里带 data-bp 的元素画虚线框 + 角标 + 尺寸标签，
 * 并画出贯穿的水平 / 垂直引导线。参考站 hero 开场动画用它。
 */
function buildBlueprint(root: HTMLElement) {
  const layer = document.createElement("div");
  layer.className = "bp";
  layer.setAttribute("aria-hidden", "true");
  root.append(layer);

  const base = root.getBoundingClientRect();
  const boxes: HTMLElement[] = [];
  const labels: HTMLElement[] = [];
  const tops = new Set<number>();
  const rights = new Set<number>();

  root.querySelectorAll<HTMLElement>("[data-bp]").forEach((el) => {
    const r = el.getBoundingClientRect();
    const box = document.createElement("div");
    box.className = "bp__box";
    box.style.cssText = `left:${r.left - base.left}px;top:${r.top - base.top}px;width:${r.width}px;height:${r.height}px`;
    const label = document.createElement("span");
    label.className = "bp__label note";
    label.dataset.text = `${el.dataset.bp} · ${Math.round(r.width)}×${Math.round(r.height)}`;
    box.append(label);
    layer.append(box);
    boxes.push(box);
    labels.push(label);
    tops.add(Math.round(r.top - base.top));
    tops.add(Math.round(r.bottom - base.top));
    rights.add(Math.round(r.right - base.left));
  });

  const guidesH = [...tops].map((top) => {
    const g = document.createElement("span");
    g.className = "bp__guide bp__guide--h";
    g.style.top = `${top}px`;
    layer.append(g);
    return g;
  });
  const guidesV = [...rights].map((left) => {
    const g = document.createElement("span");
    g.className = "bp__guide bp__guide--v";
    g.style.left = `${left}px`;
    layer.append(g);
    return g;
  });

  return { layer, boxes, labels, guidesH, guidesV };
}

export function Motion() {
  useEffect(() => {
    const root = document.documentElement;
    // StrictMode 下 effect 会卸载再挂载:第一次挂载里还没执行的 run 必须作废,否则蓝图/切词会跑两遍
    let disposed = false;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      root.classList.add("motion-ready");
      return;
    }

    // Lenis 平滑滚动 + ScrollTrigger 同步
    const lenis = new Lenis({
      duration: 1.15,
      easing: (t: number) => Math.min(1, 1.001 - 2 ** (-10 * t)),
    });
    lenis.on("scroll", ScrollTrigger.update);
    const raf = (time: number) => lenis.raf(time * 1000);
    gsap.ticker.add(raf);
    gsap.ticker.lagSmoothing(0);

    const cleanups: Array<() => void> = [];

    /** ── fill：墨水漫过。
     *  墨带锚在指针所在的那条边（data-fill-edge=top|bottom）：
     *  从上往下进入 → 墨从上往下漫过；从下往上进入 → 墨从下往上漫过。
     *  离开时墨带退回指针走的那条边，快滑时两行交接不跳。
     *  fill-js = 有 JS 时关掉纯 CSS 的 :hover 兜底，统一由 data-hot 驱动。 ── */
    const hot = { el: null as HTMLElement | null };
    const setHot = (el: HTMLElement | null, edge = "top") => {
      if (hot.el === el) return;
      hot.el?.removeAttribute("data-hot");
      hot.el = el;
      if (el) {
        el.dataset.fillEdge = edge;
        el.setAttribute("data-hot", "");
      }
    };
    /** 指针相对元素的位置决定墨带锚哪条边 */
    const edgeAt = (el: HTMLElement, y: number) => {
      const r = el.getBoundingClientRect();
      if (y > r.bottom) return "bottom";
      if (y < r.top) return "top";
      return y < r.top + r.height / 2 ? "top" : "bottom";
    };
    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      if (!e.movementX && !e.movementY) return;
      const t = e.target as HTMLElement | null;
      const next = (t?.closest?.("[data-fill]") as HTMLElement | null) ?? null;
      if (next === hot.el) return;
      // 旧元素：墨带退回指针离开的那条边
      if (hot.el) hot.el.dataset.fillEdge = edgeAt(hot.el, e.clientY);
      setHot(next, next ? edgeAt(next, e.clientY) : "top");
    };
    const onPointerOut = (e: PointerEvent) => {
      if (!hot.el) return;
      if (e.relatedTarget && hot.el.contains(e.relatedTarget as Node)) return;
      hot.el.dataset.fillEdge = edgeAt(hot.el, e.clientY);
      setHot(null);
    };
    const onScrollClear = () => {
      if (hot.el && !hot.el.matches(":hover")) setHot(null);
    };
    root.classList.add("fill-js");
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("pointerout", onPointerOut, { passive: true });
    lenis.on("scroll", onScrollClear);
    cleanups.push(() => {
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerout", onPointerOut);
      root.classList.remove("fill-js");
    });

    // ── 页内跳转：走参考站的页面切换遮罩（本站单页站，用 hash 跳转当路由切换） ──
    const onNavClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as HTMLElement)?.closest?.('a[href^="#"]') as HTMLAnchorElement | null;
      if (!a) return;
      const id = decodeURIComponent((a.getAttribute("href") ?? "").slice(1));
      const target = document.getElementById(id);
      if (!target) return;
      e.preventDefault();
      void playTransition(() => {
        lenis.scrollTo(target, { immediate: true, force: true });
        history.replaceState(history.state, "", "#" + id);
        if (!target.matches("a[href], button, input, select, textarea, [tabindex]")) target.setAttribute("tabindex", "-1");
        target.focus({ preventScroll: true });
      }, "#" + id.toUpperCase());
    };
    document.addEventListener("click", onNavClick);
    cleanups.push(() => document.removeEventListener("click", onNavClick));

    // ── 博客外链：同样先播页面切换遮罩，播完在当前标签跳到博客 ──
    // （不再开新标签；返回时由 transition.tsx 的 pageshow 复位遮罩）
    const onBlogClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as HTMLElement)?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!a) return;
      const href = a.getAttribute("href") ?? "";
      if (!href || href.startsWith("#") || !isBlogLink(href)) return;
      e.preventDefault();
      void playExternalTransition(a.href, "BLOG");
    };
    document.addEventListener("click", onBlogClick, true);
    cleanups.push(() => document.removeEventListener("click", onBlogClick, true));

    const run = () => {
      const hero = document.querySelector<HTMLElement>("[data-hero]");
      const human = document.querySelector<HTMLElement>("[data-hero-human]");
      const machine = document.querySelector<HTMLElement>("[data-hero-generate]");

      const bp = hero ? buildBlueprint(hero) : null;
      // 蓝图必须等预加载器揭开后才开始画：预加载器 1.5s 起、0.9s 揭开（2.4s 结束），
      // 提前开画 → 画引导线/出框的全过程被压在预加载器底下，用户只看到已经画好的框。
      const tl = gsap.timeline({ delay: 2.2 });

      if (bp) {
        gsap.set(bp.guidesH, { scaleX: 0 });
        gsap.set(bp.guidesV, { scaleY: 0 });
        gsap.set(bp.boxes, { opacity: 0 });
        tl.to(bp.guidesH, { scaleX: 1, duration: 1, ease: "expo.inOut", stagger: 0.04 }, 0)
          .to(bp.guidesV, { scaleY: 1, duration: 1, ease: "expo.inOut", stagger: 0.06 }, 0.1)
          .to(bp.boxes, { opacity: 1, duration: 0.3, stagger: 0.07 }, 0.35);
        bp.labels.forEach((label, i) => {
          tl.add(scramble(label, label.dataset.text ?? "", 0.5), 0.4 + i * 0.07);
        });
      }

      if (human) {
        const split = SplitText.create(human, { type: "lines", mask: "lines", aria: "none" });
        split.lines.forEach((l) => {
          const el = l as HTMLElement;
          el.style.paddingBottom = "0.12em";
          el.style.marginBottom = "-0.12em";
        });
        gsap.set(human, { "--fill": 0 });
        tl.from(split.lines, { yPercent: 110, duration: 1.1, ease: EXPO_OUT, stagger: 0.08 }, bp ? 0.55 : 0)
          .to(human, { "--fill": 1, duration: 0.7, ease: "power2.inOut" }, bp ? 1.35 : 0.8);
      }

      if (machine) {
        // 中文按空格切词无效，改为按标点 + 长度手动切词（参考站是英文站）
        const split = /[\u4e00-\u9fff]/.test(machine.textContent ?? "")
          ? { words: splitChinese(machine) }
          : { words: SplitText.create(machine, { type: "words", wordsClass: "gen-word", tag: "span", aria: "none" }).words };
        const caret = document.createElement("span");
        caret.className = "gen-caret";
        caret.setAttribute("aria-hidden", "true");
        machine.append(caret);
        const tokenEl = document.querySelector<HTMLElement>("[data-gen-tokens]");
        const msEl = document.querySelector<HTMLElement>("[data-gen-ms]");
        gsap.set(split.words, { opacity: 0, filter: "blur(8px)", yPercent: 20 });

        let cursor = 0;
        const gen = gsap.timeline();
        split.words.forEach((word, i) => {
          gen.to(word, {
            opacity: 1,
            filter: "blur(0px)",
            yPercent: 0,
            duration: 0.5,
            ease: EXPO_OUT,
            onStart: () => {
              word.after(caret);
              if (tokenEl) tokenEl.textContent = String(Math.round((i + 1) * 1.33));
            },
          }, cursor);
          cursor += gsap.utils.random(0.03, 0.12) + (/[.,:]$/.test(word.textContent ?? "") ? 0.22 : 0);
        });
        const clock = { ms: 0 };
        gen.to(clock, {
          ms: Math.round(cursor * 1000),
          duration: cursor,
          ease: "none",
          onUpdate: () => {
            if (msEl) msEl.textContent = String(Math.round(clock.ms));
          },
        }, 0);
        gen.add(() => caret.classList.add("is-idle"));
        tl.add(gen, bp ? 1.6 : -0.7);
      }

      tl.from("[data-hero-fade]", { opacity: 0, y: 16, duration: 1, ease: EXPO_OUT, stagger: 0.08 }, "-=0.6");

      if (bp) {
        tl.to(bp.labels, { opacity: 0, duration: 0.4, stagger: 0.03 }, "+=0.2")
          .to(bp.boxes, { opacity: 0, duration: 0.6, stagger: 0.04 }, "<0.1")
          .to(bp.guidesH, { scaleX: 0, transformOrigin: "right center", duration: 0.9, ease: "expo.inOut", stagger: 0.03 }, "<")
          .to(bp.guidesV, { scaleY: 0, transformOrigin: "center bottom", duration: 0.9, ease: "expo.inOut" }, "<")
          .add(() => bp.layer.remove());
      }

      // ── 滚动揭示 ──
      document.querySelectorAll<HTMLElement>('[data-reveal="lines"]').forEach((el) => {
        const split = SplitText.create(el, {
          type: "lines",
          mask: "lines",
          aria: "none",
          autoSplit: true,
          onSplit: (s) => {
            s.lines.forEach((l) => {
              const el = l as HTMLElement;
              el.style.paddingBottom = "0.12em";
              el.style.marginBottom = "-0.12em";
            });
            gsap.from(s.lines, {
              yPercent: 110,
              duration: 1.1,
              ease: EXPO_OUT,
              stagger: 0.07,
              scrollTrigger: { trigger: el, start: "top 85%", once: true },
            });
          },
        });
        cleanups.push(() => split.revert());
      });

      const ups = [...document.querySelectorAll<HTMLElement>('[data-reveal="up"]')].filter(
        (el) => el.getBoundingClientRect().top > innerHeight * 0.88,
      );
      if (ups.length) {
        gsap.set(ups, { autoAlpha: 0, y: 48, force3D: true });
        ScrollTrigger.batch(ups, {
          start: "top 88%",
          once: true,
          onEnter: (batch) =>
            gsap.to(batch, {
              autoAlpha: 1,
              y: 0,
              duration: 1.3,
              ease: "power3.out",
              stagger: 0.09,
              overwrite: true,
              clearProps: "transform,opacity,visibility",
            }),
        });
      }

      // ── 主张 wireframe：滚动擦除描边 → 实心 ──
      document.querySelectorAll<HTMLElement>("[data-wireframe]").forEach((section) => {
        const solids = section.querySelectorAll<HTMLElement>("[data-wf-solid]");
        const notes = section.querySelectorAll<HTMLElement>("[data-wf-note]");
        const t = gsap.timeline({
          defaults: { ease: "none" },
          scrollTrigger: { trigger: section, start: "top 65%", end: "bottom 60%", scrub: true },
        });
        t.fromTo(
          solids,
          { clipPath: "inset(-0.35em 100% -0.45em 0em)" },
          { clipPath: "inset(-0.35em 0% -0.45em 0em)", stagger: 0.6 },
        );
        t.to(notes, { opacity: 0.15 }, 0.4);
      });

      // ── 过程横线：滚动中从左画出 ──
      document.querySelectorAll<HTMLElement>("[data-draw]").forEach((el) => {
        gsap.fromTo(
          el,
          { scaleX: 0 },
          {
            scaleX: 1,
            transformOrigin: "left center",
            ease: POWER4_INOUT,
            scrollTrigger: { trigger: el, start: "top 90%", end: "top 45%", scrub: true },
          },
        );
      });

      // ── 视差 ──
      document.querySelectorAll<HTMLElement>("[data-parallax]").forEach((el) => {
        const amount = Number(el.dataset.parallax) || 12;
        gsap.fromTo(
          el,
          { yPercent: -amount },
          {
            yPercent: amount,
            force3D: true,
            ease: "none",
            scrollTrigger: { trigger: el.parentElement ?? el, start: "top bottom", end: "bottom top", scrub: true },
          },
        );
      });

      // ── SVG 描线（work stage 蓝图） ──
      document.querySelectorAll<HTMLElement>("[data-plot]").forEach((fig) => {
        const paths = fig.querySelectorAll<SVGPathElement>('path[pathLength="1"]');
        const dots = fig.querySelectorAll<HTMLElement>("[data-plot-dot]");
        const fills = fig.querySelectorAll<HTMLElement>("[data-plot-fill]");
        const texts = fig.querySelectorAll<SVGTextElement>("text");
        const stagger = (count: number, total: number, max: number) =>
          Math.min(total, max / Math.max(count, 1));
        const t = gsap.timeline({
          defaults: { ease: "none" },
          scrollTrigger: { trigger: fig, start: "top 85%", end: "bottom 60%", scrub: true },
        });
        const step = stagger(paths.length, 0.12, 0.9);
        t.fromTo(paths, { strokeDashoffset: 1 }, { strokeDashoffset: 0, stagger: step }, 0);
        t.fromTo(dots, { scale: 0 }, { scale: 1, transformOrigin: "50% 50%", stagger: stagger(dots.length, 0.06, 0.6), ease: "back.out(3)" }, 0.3);
        t.fromTo(fills, { scaleX: 0 }, { scaleX: 1, transformOrigin: "0% 50%", stagger: stagger(fills.length, 0.06, 0.5) }, 0.35);
        t.fromTo(texts, { opacity: 0 }, { opacity: 1, stagger: stagger(texts.length, 0.05, 0.4) }, 0.4);
      });

      root.classList.add("motion-ready");
      ScrollTrigger.refresh();
    };

    // 参考站：等字体加载完再开场，避免文字测量不准
    const ready = document.fonts?.ready ?? Promise.resolve();
    ready.then(() => {
      requestAnimationFrame(() => {
        setTimeout(() => {
          if (!disposed) run();
        }, 120);
      });
    });

    return () => {
      disposed = true;
      cleanups.forEach((fn) => fn());
      gsap.ticker.remove(raf);
      lenis.destroy();
      ScrollTrigger.getAll().forEach((st) => st.kill());
      root.classList.remove("motion-ready");
    };
  }, []);

  return null;
}