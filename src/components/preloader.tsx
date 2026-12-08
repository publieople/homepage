"use client";

import { Monogram } from "./monogram";

/**
 * 预加载器：纯 CSS 驱动（与参考站一致）。
 *  - monogram 描线（is-plotting）+ 百分比计数（CSS counter）
 *  - 1.2s 后整块向上揭开（clip-path inset(0 0 100%) + visibility hidden）
 */
export function Preloader() {
  return (
    <div className="preloader" aria-hidden="true">
      <div className="preloader__meta note">
        <span>Plotting for-people.cn</span>
        <span>rev. 2026</span>
      </div>
      <Monogram className="preloader__mark is-plotting" />
      <div className="preloader__meta note">
        <span>人 + 机器</span>
        <span className="preloader__count" />
      </div>
    </div>
  );
}