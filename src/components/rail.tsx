"use client";

import { useEffect, useState } from "react";

const SECTIONS = [
  { id: "work", label: "作品" },
  { id: "cap", label: "能力" },
  { id: "about", label: "关于" },
  { id: "blog", label: "写作" },
  { id: "contact", label: "联系" },
];

export function Rail() {
  const [label, setLabel] = useState("作品");

  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          const el = e.target as HTMLElement;
          if (e.isIntersecting && el.dataset.rail) {
            setLabel(el.dataset.rail);
          }
        }
      },
      { rootMargin: "-45% 0px -45% 0px" },
    );
    document.querySelectorAll("[data-rail]").forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);

  return (
    <div className="rail" aria-hidden="true">
      <span className="rail__mark">PO.</span>
      <span className="rail__txt">{label}</span>
    </div>
  );
}
