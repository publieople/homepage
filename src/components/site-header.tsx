"use client";

import { useEffect, useRef, useState } from "react";
import { Monogram } from "./monogram";
import { ThemeToggle } from "./theme-toggle";

// 编号 = 目标区块在页面里的编号（work.tsx [02] / capabilities.tsx [03] / about.tsx [04] / blog.tsx [06]）
const NAV = [
  { n: "02", label: "作品", href: "#work" },
  { n: "03", label: "能力", href: "#cap" },
  { n: "04", label: "关于", href: "#about" },
  { n: "06", label: "写作", href: "#blog" },
];

const ACCENTS = ["blue", "orange", "lime"];

export function SiteHeader() {
  const fillRef = useRef<HTMLSpanElement>(null);
  const tagRef = useRef<HTMLSpanElement>(null);
  const [paletteOpen, setPaletteOpen] = useState(false);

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
        <a href="#top" className="brand" aria-label="人民公仆, 首页">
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

      <Palette open={paletteOpen} onClose={() => setPaletteOpen(false)} />
    </>
  );
}

function Palette({ open, onClose }: { open: boolean; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dlg = ref.current;
    if (!dlg) return;
    if (open && !dlg.open) dlg.showModal();
    if (!open && dlg.open) dlg.close();
  }, [open]);

  return (
    <dialog className="palette" ref={ref} onClose={onClose}>
      <div className="palette__box">
        <div className="palette__search">
          <span className="note note--accent">⌘</span>
          <input placeholder="跳到…" autoComplete="off" />
          <button type="button" className="palette__close note" onClick={onClose}>
            ESC
          </button>
        </div>
        <div className="palette__list">
          <p className="palette__group note">跳转</p>
          {NAV.map((item) => (
            <a
              key={item.href}
              href={item.href}
              role="option"
              aria-selected="false"
              onClick={onClose}
            >
              <span>{item.label}</span>
              <span className="note">{item.n}</span>
            </a>
          ))}
          <p className="palette__group note">外部</p>
          <a
            href="https://github.com/publieople"
            role="option"
            aria-selected="false"
            target="_blank"
            rel="noopener"
            onClick={onClose}
          >
            <span>GitHub</span>
            <span className="note">↗</span>
          </a>
          <a
            href="https://blog.for-people.cn/"
            role="option"
            aria-selected="false"
            rel="noopener"
            onClick={onClose}
          >
            <span>博客</span>
            <span className="note">→</span>
          </a>
          <a
            href="mailto:z2631792752@gmail.com"
            role="option"
            aria-selected="false"
            onClick={onClose}
          >
            <span>发邮件</span>
            <span className="note">@</span>
          </a>
        </div>
      </div>
    </dialog>
  );
}
