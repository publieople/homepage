"use client";

import { useEffect } from "react";

/**
 * 自定义光标：十字准线 + 方块游标 + 坐标读数 + 可交互文案。
 * 移植自参考站 motion.js 的 gr()：
 *  - 准线用 gsap.quickTo 追指针（横线跟 y、竖线跟 x，各 0.12s power3.out）
 *  - 指针靠近按钮时按钮被轻微吸引（0.25 / 0.35 系数），离开弹回（elastic.out）
 *  - 悬停链接时方块变圆环并旋转 45°，读数换文案
 */
import { gsap } from "gsap";

export function Cursor() {
  useEffect(() => {
    if (!matchMedia("(pointer: fine)").matches) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const el = document.createElement("div");
    el.className = "cursor";
    el.setAttribute("aria-hidden", "true");
    el.innerHTML = [
      '<span class="cursor__h"></span>',
      '<span class="cursor__v"></span>',
      '<span class="cursor__pt"><span class="cursor__ring"></span><span class="cursor__label note"></span></span>',
    ].join("");
    document.body.append(el);
    document.documentElement.classList.add("has-cursor");

    const h = el.querySelector(".cursor__h") as HTMLElement;
    const v = el.querySelector(".cursor__v") as HTMLElement;
    const pt = el.querySelector(".cursor__pt") as HTMLElement;
    const label = el.querySelector(".cursor__label") as HTMLElement;

    const quick = { duration: 0.12, ease: "power3.out" };
    const setH = gsap.quickTo(h, "y", quick);
    const setV = gsap.quickTo(v, "x", quick);
    const setPtX = gsap.quickTo(pt, "x", { duration: 0.2, ease: "power3.out" });
    const setPtY = gsap.quickTo(pt, "y", { duration: 0.2, ease: "power3.out" });

    let hovered: HTMLElement | null = null;
    let magnetic: HTMLElement | null = null;

    const readout = (x: number, y: number) =>
      `x ${String(Math.round(x)).padStart(4, "0")} · y ${String(Math.round(y)).padStart(4, "0")}`;

    const onMove = (e: PointerEvent) => {
      el.classList.add("is-visible");
      setH(e.clientY);
      setV(e.clientX);
      setPtX(e.clientX);
      setPtY(e.clientY);
      if (!hovered) label.textContent = readout(e.clientX, e.clientY);
      // 指针压在文字上时收起坐标，别挡着读
      const over = e.target as Node | null;
      el.classList.toggle(
        "is-text",
        !!over && [...over.childNodes].some((n) => n.nodeType === Node.TEXT_NODE && !!n.textContent?.trim()),
      );

      const target = e.target as HTMLElement | null;
      const btn = target?.closest?.(".btn, .tool") as HTMLElement | null;
      if (btn !== magnetic) {
        if (magnetic) {
          gsap.to(magnetic, { x: 0, y: 0, duration: 0.6, ease: "elastic.out(1, 0.4)" });
        }
        magnetic = btn;
      }
      if (magnetic) {
        const r = magnetic.getBoundingClientRect();
        gsap.to(magnetic, {
          x: (e.clientX - (r.left + r.width / 2)) * 0.25,
          y: (e.clientY - (r.top + r.height / 2)) * 0.35,
          duration: 0.4,
          ease: "power3.out",
        });
      }
    };

    const onOver = (e: PointerEvent) => {
      const t = e.target as HTMLElement | null;
      const node = t?.closest?.("[data-cursor], a, button, summary") as HTMLElement | null;
      if (node === hovered) return;
      hovered = node;
      el.classList.toggle("is-hover", !!node);
      if (!node) {
        label.textContent = readout(e.clientX, e.clientY);
        return;
      }
      const a = node as HTMLAnchorElement;
      label.textContent =
        node.dataset.cursor ??
        (node.tagName === "A" && a.href.startsWith("mailto:")
          ? "write"
          : node.tagName === "A" && a.origin !== location.origin
            ? "visit ↗"
            : node.tagName === "A"
              ? "open →"
              : "click");
    };

    const onLeave = () => el.classList.remove("is-visible");
    const onDown = () => el.classList.add("is-down");
    const onUp = () => el.classList.remove("is-down");

    window.addEventListener("pointermove", onMove, { passive: true });
    document.addEventListener("pointerover", onOver, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave);
    window.addEventListener("pointerdown", onDown);
    window.addEventListener("pointerup", onUp);

    return () => {
      window.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerover", onOver);
      document.documentElement.removeEventListener("pointerleave", onLeave);
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointerup", onUp);
      document.documentElement.classList.remove("has-cursor");
      el.remove();
    };
  }, []);

  return null;
}