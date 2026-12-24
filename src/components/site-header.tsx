"use client";

import { useEffect, useRef, useState } from "react";
import { Monogram } from "./monogram";
import { ThemeToggle } from "./theme-toggle";
import { NAV, Palette } from "./palette";

const ACCENTS = ["blue", "orange", "lime"];

export function SiteHeader() {
  const fillRef = useRef<HTMLSpanElement>(null);
  const tagRef = useRef<HTMLSpanElement>(null);
  const brandRef = useRef<HTMLAnchorElement>(null);
  const [paletteOpen, setPaletteOpen] = useState(false);

  // 标志的进场动画（最晚 3.1s 结束）播完后撤掉，之后悬停只循环擦除与重现
  useEffect(() => {
    const t = window.setTimeout(() => brandRef.current?.setAttribute("data-live", ""), 3200);
    return () => window.clearTimeout(t);
  }, []);

  useEffect(() => {
    const onScroll = () => {
      const h = document.documentElement.scrollHeight - window.innerHeight;
      const p = h > 0 ? Math.min(1, Math.max(0, window.scrollY / h)) : 0;
      const fill = fillRef.current;
      const tag = tagRef.current;
      if (fill) fill.style.transform = `translateX(${-100 + p * 100}%)`;
      if (tag) {
        tag.textContent = `${Math.round(p * 100)}%`;
        tag.classList.toggle("is-on", p > 0.005);
      }
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen((v) => !v);
      }
      if (e.key === "Escape") setPaletteOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const cycleAccent = () => {
    const root = document.documentElement;
    const i = ACCENTS.indexOf(root.dataset.accent || "blue");
    const next = ACCENTS[(i + 1) % ACCENTS.length];
    root.dataset.accent = next;
    try {
      localStorage.setItem("pg-accent", next);
    } catch {}
  };

  return (
    <>
      <header className="site-header wrap">
        <a ref={brandRef} href="#top" className="brand" aria-label="人民公仆, 首页">
          <Monogram className="brand__mark" />
          <span className="brand__name note note--ink">
            人民公仆<span className="brand__role"> / AI 应用工程</span>
          </span>
        </a>

        <nav className="nav" aria-label="主导航">
          <ul>
            {NAV.map((item) => (
              <li key={item.href}>
                <a href={item.href} className="nav__link">
                  <span className="note" aria-hidden="true">{item.n}</span>
                  <span className="nav__label">{item.label}</span>
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <div className="tools">
          <ThemeToggle />
          <button
            type="button"
            className="tool"
            onClick={cycleAccent}
            aria-label="切换强调色"
          >
            <span className="swatch" />
          </button>
          <button
            type="button"
            className="tool tool--kbd note"
            onClick={() => setPaletteOpen(true)}
            aria-label="打开命令面板"
          >
            ⌘K
          </button>
          <button
            type="button"
            className="tool tool--menu note"
            onClick={() => setPaletteOpen(true)}
          >
            菜单
          </button>
          <a href="#contact" className="btn header-cta">找我聊聊</a>
        </div>

        <div className="hd-rule" aria-hidden="true">
          <span className="hd-rule__fill" ref={fillRef}>
            <span className="hd-rule__tag note" ref={tagRef}>0%</span>
          </span>
        </div>
      </header>

      <Palette open={paletteOpen} onClose={() => setPaletteOpen(false)} base="" />
    </>
  );
}
