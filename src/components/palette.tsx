"use client";

import { useEffect, useRef } from "react";

// 编号 = 目标区块在页面里的编号（work.tsx [02] / capabilities.tsx [03] / about.tsx [04] / blog.tsx [06]）
export const NAV = [
  { n: "02", label: "作品", href: "#work" },
  { n: "03", label: "能力", href: "#cap" },
  { n: "04", label: "关于", href: "#about" },
  { n: "06", label: "写作", href: "#blog" },
];

/** base：站内在 /resume 这类子页用 "/"，把锚点指回首页 */
export function Palette({
  open,
  onClose,
  base,
}: {
  open: boolean;
  onClose: () => void;
  base: string;
}) {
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
              href={base + item.href}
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
