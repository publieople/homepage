"use client";

import { useEffect, useState } from "react";
import { ThemeToggle } from "./theme-toggle";
import { Palette } from "./palette";

/** /resume 复用站点的工具：明暗切换 + ⌘K 命令面板（锚点指回首页） */
export function ResumeTools() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((v) => !v);
      }
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <>
      <ThemeToggle />
      <button
        type="button"
        className="tool tool--kbd note"
        onClick={() => setOpen(true)}
        aria-label="打开命令面板"
      >
        ⌘K
      </button>
      <Palette open={open} onClose={() => setOpen(false)} base="/" />
    </>
  );
}
