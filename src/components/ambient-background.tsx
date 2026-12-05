"use client";

/**
 * Ambient page background: soft colour fields, a hairline grid and a grain
 * layer, all fixed behind the transparent screens so the six pages read as one
 * continuous surface. Pure CSS (no canvas, no listeners): the pager moves a
 * transformed container, so a fixed layer outside it stays still and keeps the
 * background continuous across screens.
 */
export function AmbientBackground() {
  return (
    <div aria-hidden className="ambient">
      <div className="ambient-field" />
      <div className="ambient-grid" />
      <div className="ambient-sheen" />
      <div className="ambient-vignette" />
    </div>
  );
}
