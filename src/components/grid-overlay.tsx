"use client";

import { useEffect } from "react";

/** 12 列栅格叠加层：⌥G 开关（参考站同名机制） */
export function GridOverlay() {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.altKey && !e.metaKey && !e.ctrlKey && e.code === "KeyG") {
        e.preventDefault();
        const root = document.documentElement;
        root.dataset.grid = root.dataset.grid === "on" ? "off" : "on";
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <div className="grid-overlay" aria-hidden="true">
      <div className="grid-12">
        {Array.from({ length: 12 }, (_, i) => (
          <span key={i} />
        ))}
      </div>
    </div>
  );
}