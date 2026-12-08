"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/**
 * 明暗切换：圆形扩散（clip-path circle 从按钮中心扩张到全屏）。
 * 移植自已上线站点的 mode-toggle.tsx + globals.css 的 ::view-transition 规则。
 */
export function ThemeToggle() {
  const [isDark, setIsDark] = useState(true);
  const btnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const read = () =>
      setIsDark(document.documentElement.dataset.theme === "dark");
    read();
    const observer = new MutationObserver(read);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme"],
    });
    return () => observer.disconnect();
  }, []);

  const toggle = useCallback(() => {
    const btn = btnRef.current;
    if (!btn) return;

    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const { top, left, width, height } = btn.getBoundingClientRect();
    const cx = left + width / 2;
    const cy = top + height / 2;
    const maxRadius = Math.hypot(Math.max(cx, vw - cx), Math.max(cy, vh - cy));

    const clipFrom = `circle(0px at ${cx}px ${cy}px)`;
    const clipTo = `circle(${maxRadius}px at ${cx}px ${cy}px)`;

    const apply = () => {
      const next = isDark ? "light" : "dark";
      setIsDark(next === "dark");
      document.documentElement.dataset.theme = next;
      try {
        localStorage.setItem("pg-theme", next);
      } catch {}
    };

    if (typeof document.startViewTransition !== "function") {
      apply();
      return;
    }

    const root = document.documentElement;
    root.style.setProperty("--mode-vt-clip-from", clipFrom);
    root.style.setProperty("--mode-vt-clip-to", clipTo);
    root.style.setProperty("--mode-vt-duration", "500ms");

    const done = () => {
      root.style.removeProperty("--mode-vt-clip-from");
      root.style.removeProperty("--mode-vt-clip-to");
      root.style.removeProperty("--mode-vt-duration");
    };

    const transition = document.startViewTransition(apply);
    // 过渡被跳过时 finished/ready 会 reject,不接住就是 unhandled rejection（dev 下直接报错）
    transition.finished.then(done, done);
    transition.ready.then(
      () => {
        document.documentElement.animate(
          { clipPath: [clipFrom, clipTo] },
          {
            duration: 500,
            easing: "ease-in-out",
            fill: "forwards",
            pseudoElement: "::view-transition-new(root)",
          },
        );
      },
      done,
    );
  }, [isDark]);

  return (
    <button
      ref={btnRef}
      type="button"
      className="tool"
      onClick={toggle}
      aria-label={isDark ? "切换到亮色模式" : "切换到暗色模式"}
    >
      <svg viewBox="0 0 20 20" aria-hidden="true">
        <circle cx="10" cy="10" r="7.25" />
        <path d="M10 2.75a7.25 7.25 0 0 1 0 14.5z" />
      </svg>
    </button>
  );
}
