"use client";

import { useServerInsertedHTML } from "next/navigation";

/**
 * 主题预置脚本：首次绘制前给 <html> 打上 data-theme / data-accent，
 * 否则选了亮色的用户会先看到一帧暗色（FOUC）。
 *
 * 用 useServerInsertedHTML 注入到 SSR 的 HTML 流里，也就是 React 组件树之外：
 * 直接写在 layout 的 <head> 里，React 19 在客户端重建组件树时会报
 * "Encountered a script tag while rendering React component"
 * （React 自己创建的 <script> 永远不会在客户端执行）。
 */
const CODE = `(function(){
  try {
    var t = localStorage.getItem("pg-theme");
    if (!t) t = matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
    document.documentElement.dataset.theme = t;
    document.documentElement.dataset.accent = localStorage.getItem("pg-accent") || "blue";
  } catch (e) {}
})();`;

export function ThemeScript() {
  useServerInsertedHTML(() => <script dangerouslySetInnerHTML={{ __html: CODE }} />);
  return null;
}
