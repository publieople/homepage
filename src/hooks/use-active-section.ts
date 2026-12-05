"use client";

import { useState, useEffect, useRef } from "react";

/** Maps the ScrollStack's covering-screen index (1-based) to its section id. */
const STACK_ORDER = ["hero", "about", "projects"];
const FLOW_IDS = ["blog", "resume", "contact"];

/**
 * Returns the id of the currently-visible page section across the whole page.
 *
 * Two layouts are supported:
 *  - pager mode: Swiper owns the scroll, so the active screen is whatever it
 *    last announced through the "pager:change" event;
 *  - flow mode: the first three sections live inside a sticky ScrollStack where
 *    every pinned layer still occupies the viewport, so a plain
 *    IntersectionObserver reports them all as visible and never advances. We
 *    read the stack's own computed covering-screen index (data-active) instead
 *    and use getBoundingClientRect() for the trailing flow sections.
 */
export function useActiveSection() {
  const [active, setActive] = useState("hero");
  const prev = useRef("hero");

  useEffect(() => {
    const stack = document.querySelector('[data-od-id="stack"]');
    const vhMiddle = () => window.innerHeight * 0.4;
    const pagerOn = () => document.documentElement.dataset.pager === "on";

    const getStackActive = () => {
      const idx = stack ? Number(stack.getAttribute("data-active") ?? "1") : 1;
      return STACK_ORDER[Math.min(STACK_ORDER.length - 1, Math.max(0, idx - 1))];
    };

    const getFlowActive = () => {
      let chosen: string | null = null;
      for (const id of FLOW_IDS) {
        const el = document.getElementById(id);
        if (!el) continue;
        if (el.getBoundingClientRect().top <= vhMiddle()) chosen = id;
      }
      return chosen ?? "hero";
    };

    const commit = (next: string) => {
      if (prev.current !== next) {
        prev.current = next;
        setActive(next);
      }
    };

    const update = () => {
      if (pagerOn()) return;
      let next = "hero";
      if (stack) {
        const r = stack.getBoundingClientRect();
        const stackEnd = r.top + window.scrollY + r.height;
        next =
          window.scrollY + vhMiddle() < stackEnd
            ? getStackActive()
            : getFlowActive();
      } else {
        next = getFlowActive();
      }
      commit(next);
    };

    const onPager = (event: Event) => {
      const detail = (event as CustomEvent<{ id: string }>).detail;
      if (detail?.id) commit(detail.id);
    };

    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    window.addEventListener("pager:change", onPager);

    // When the stack recomputes its covering screen it writes data-active;
    // reflect that into the label without waiting for a scroll event.
    const mo = stack ? new MutationObserver(update) : null;
    if (stack) {
      mo!.observe(stack, { attributes: true, attributeFilter: ["data-active"] });
    }

    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
      window.removeEventListener("pager:change", onPager);
      mo?.disconnect();
    };
  }, []);

  return active;
}
