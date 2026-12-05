"use client";

import React, { useEffect, useRef, useState } from "react";
import { Swiper, SwiperSlide } from "swiper/react";
import type { Swiper as SwiperInstance } from "swiper/types";
import { A11y, Keyboard, Mousewheel } from "swiper/modules";
import "swiper/css";
import { ScrollStack } from "@/components/sections/scroll-stack";
import { KeyboardPager } from "@/components/keyboard-pager";
import { SnapGuard } from "@/components/snap-guard";

export type PagerScreen = { id: string; node: React.ReactNode };

/** Desktop windows tall enough that every screen fits without inner scrolling. */
const MIN_HEIGHT = 860;
const MIN_WIDTH = 1024;

function canUsePager() {
  if (typeof window === "undefined") return false;
  const fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  return fine && window.innerWidth >= MIN_WIDTH && window.innerHeight >= MIN_HEIGHT;
}

/** Publish the active screen so the header label and the dots stay in sync. */
function publishActive(id: string, index: number) {
  document.documentElement.dataset.active = id;
  window.dispatchEvent(new CustomEvent("pager:change", { detail: { id, index } }));
}

/**
 * Full-page paging for the home page.
 *
 * Pager mode hands the six screens to Swiper (vertical, cards effect with
 * rotation off) so one wheel notch / swipe advances exactly one screen.
 * Flow mode is the old native-scroll layout and is used on touch devices,
 * narrow windows and short viewports — Swiper pins its container to the
 * viewport, so a screen that cannot fit would become unreachable.
 */
export function PagePager({
  screens,
  footer,
}: {
  screens: PagerScreen[];
  footer: React.ReactNode;
}) {
  // Flow is the default so the static export (and a no-JS visitor) still gets
  // the full page; paging is swapped in after mount when the window qualifies.
  const [mode, setMode] = useState<"pager" | "flow">("flow");
  const rootRef = useRef<HTMLDivElement>(null);
  const hashListener = useRef<(() => void) | null>(null);

  useEffect(() => {
    return () => {
      if (hashListener.current) {
        window.removeEventListener("pager:go", hashListener.current);
      }
    };
  }, []);

  // Decide once on mount, then keep the decision fresh on resize.
  useEffect(() => {
    const decide = () => {
      const next = canUsePager() ? "pager" : "flow";
      setMode((prev) => (prev === next ? prev : next));
    };
    decide();
    window.addEventListener("resize", decide);
    return () => window.removeEventListener("resize", decide);
  }, []);

  // Safety net: if a screen still overflows the viewport, drop back to flow
  // scrolling instead of trapping content behind the pinned container.
  useEffect(() => {
    if (mode !== "pager") {
      if (mode === "flow") document.documentElement.dataset.pager = "off";
      return;
    }
    document.documentElement.dataset.pager = "on";
    publishActive(screens[0]?.id ?? "hero", 0);

    let timer = 0;
    timer = window.setTimeout(() => {
      const vh = window.innerHeight;
      // scrollHeight is unusable here: the liquid CTA paints a glow far outside
      // its row, and absolutely positioned overflow inflates it. Measure the
      // in-flow content box instead.
      const contentBottom = (section: HTMLElement) => {
        const box = section.querySelector<HTMLElement>(":scope > div") ?? section;
        return Math.max(
          0,
          ...Array.from(box.children).map(
            (child) =>
              (child as HTMLElement).offsetTop + (child as HTMLElement).offsetHeight
          )
        );
      };
      const overflowing = Array.from(
        rootRef.current?.querySelectorAll<HTMLElement>(".pager-screen section") ?? []
      ).filter((section) => contentBottom(section) > vh + 2);
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (window as any).__pagerOverflow = overflowing.map((el) => ({
        id: el.closest(".swiper-slide")?.getAttribute("data-hash"),
        h: contentBottom(el),
        vh,
        kids: Array.from(el.children).map((child) => ({
          tag: child.tagName,
          cls: String((child as HTMLElement).className).slice(0, 40),
          h: Math.round(child.getBoundingClientRect().height),
        })),
      }));
      if (overflowing.length > 0) setMode("flow");
    }, 700);
    return () => window.clearTimeout(timer);
  }, [mode, screens]);

  if (mode === "flow") {
    return (
      <div ref={rootRef}>
        <SnapGuard />
        <KeyboardPager />
        <main>
          <ScrollStack height={3}>
            {screens.slice(0, 3).map((screen) => (
              <React.Fragment key={screen.id}>{screen.node}</React.Fragment>
            ))}
          </ScrollStack>
          {screens.slice(3).map((screen) => (
            <React.Fragment key={screen.id}>{screen.node}</React.Fragment>
          ))}
        </main>
        {footer}
      </div>
    );
  }

  const initial = Math.max(
    0,
    screens.findIndex((screen) => `#${screen.id}` === window.location.hash)
  );

  return (
    <div ref={rootRef} className="page-pager">
      <Swiper
        className="page-swiper"
        modules={[Mousewheel, Keyboard, A11y]}
        direction="vertical"
        slidesPerView={1}
        speed={620}
        initialSlide={initial}
        mousewheel={{ forceToAxis: true, thresholdDelta: 12, thresholdTime: 350 }}
        keyboard={{ enabled: true, onlyInViewport: true }}
        // HashNavigation is not used: it resolves "#resume" one slide too far.
        // The hash is mirrored by hand in onSlideChange and pushed by the header.
        onSwiper={(swiper: SwiperInstance) => {
          // Push-only navigation: the header and the dots dispatch "pager:go"
          // instead of mutating location.hash, because a hash change makes the
          // browser scroll the overflow-hidden container itself and the page
          // lands one screen past the requested one.
          const go = (event?: Event) => {
            const id =
              (event as CustomEvent<{ id: string }> | undefined)?.detail?.id ??
              window.location.hash.replace("#", "");
            const index = screens.findIndex((screen) => screen.id === id);
            if (index >= 0 && index !== swiper.activeIndex) swiper.slideTo(index);
          };
          swiper.el.scrollTop = 0;
          go();
          hashListener.current = go;
          window.addEventListener("pager:go", go);
        }}
        a11y={{ enabled: true }}
        onSlideChange={(swiper: SwiperInstance) => {
          const screen = screens[swiper.activeIndex];
          // Fragment navigation can leave scrollTop behind on the clipped
          // container; Swiper only owns the transform.
          swiper.el.scrollTop = 0;
          if (screen) publishActive(screen.id, swiper.activeIndex);
          if (screen && window.location.hash !== `#${screen.id}`) {
            history.replaceState(null, "", `#${screen.id}`);
          }
        }}
      >
        {screens.map((screen, index) => (
          <SwiperSlide key={screen.id} data-hash={screen.id} className="page-slide">
            <div className="pager-screen h-full">
              {screen.node}
              {index === screens.length - 1 ? footer : null}
            </div>
          </SwiperSlide>
        ))}
      </Swiper>
    </div>
  );
}
