"use client";

import { useEffect } from "react";

/**
 * Keyboard paging for the six-screen layout.
 *
 * Snapping is `proximity`, so a half-screen stop is legal — that is what makes
 * wheel and trackpad scrolling feel unforced. Keyboard users still expect
 * PageDown / ArrowDown to land on a screen boundary, so this walks the snap
 * positions itself.
 *
 * Positions cannot be read from the stack screens: the hero/about/projects
 * screens are `position: sticky`, so once pinned they all report the same
 * viewport-relative top. The stack exposes one `.snap-marker` per screen at a
 * stable document offset, and the tail screens are not sticky, so both are
 * measured in document coordinates instead.
 */
export function KeyboardPager() {
  useEffect(() => {
    const positions = () => {
      const tops: number[] = [];
      const add = (el: Element) =>
        tops.push(Math.round(el.getBoundingClientRect().top + window.scrollY));

      document.querySelectorAll(".snap-stack .snap-marker").forEach(add);
      document
        .querySelectorAll(".snap-screen")
        .forEach((screen) => {
          if (!screen.closest(".snap-stack")) add(screen);
        });
      const footer = document.querySelector("footer");
      if (footer) add(footer);

      return Array.from(new Set(tops)).sort((a, b) => a - b);
    };

    const goTo = (top: number | undefined) => {
      if (top === undefined) return;
      window.scrollTo({ top, behavior: "smooth" });
    };

    const onKey = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      if (target && /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName)) return;
      if (target?.isContentEditable) return;
      if (document.documentElement.dataset.snap !== "on") return;

      const key = event.key;
      const forward = key === "PageDown" || key === "ArrowDown" || (key === " " && !event.shiftKey);
      const backward = key === "PageUp" || key === "ArrowUp" || (key === " " && event.shiftKey);
      // Space on a focused control must activate it, not turn the page.
      if (key === " " && target?.closest("a, button, [role='button'], summary")) return;

      const isHome = key === "Home";
      const isEnd = key === "End";
      if (!forward && !backward && !isHome && !isEnd) return;

      const tops = positions();
      if (!tops.length) return;
      event.preventDefault();

      if (isHome) return goTo(tops[0]);
      if (isEnd) return goTo(tops[tops.length - 1]);

      const y = window.scrollY;
      const edge = 4;
      const next = forward
        ? tops.find((top) => top > y + edge)
        : [...tops].reverse().find((top) => top < y - edge);
      goTo(next);
    };

    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return null;
}

export default KeyboardPager;