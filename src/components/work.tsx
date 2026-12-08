"use client";

import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { WORK } from "@/data/content";
import { WorkArt } from "./work-art";

const STAGES = ["立项", "构建", "交付"];

export function Work() {
  const rootRef = useRef<HTMLDivElement>(null);

  /* 成品层逐态：点击画面 / 横向拖动 / 按钮都能推进，与参考站的 drag ↔ 同义 */
  const [steps, setSteps] = useState<number[]>(() => WORK.map(() => 0));
  /* 蓝图 ↔ 成品 视图切换 */
  const [views, setViews] = useState<string[]>(() => WORK.map(() => "live"));
  const dragX = useRef<Record<number, number | null>>({});

  const bump = (i: number, dir: number) => {
    const n = WORK[i]?.states.length ?? 1;
    setSteps((prev) => prev.map((s, k) => (k === i ? (s + dir + n) % n : s)));
  };
  const toggleView = (i: number) =>
    setViews((prev) => prev.map((v, k) => (k === i ? (v === "live" ? "plan" : "live") : v)));
  const onDown = (i: number) => (e: ReactPointerEvent<HTMLDivElement>) => {
    dragX.current[i] = e.clientX;
  };
  const onUp = (i: number) => (e: ReactPointerEvent<HTMLDivElement>) => {
    const x0 = dragX.current[i];
    dragX.current[i] = null;
    if (x0 === null) return;
    const dx = e.clientX - x0;
    bump(i, Math.abs(dx) > 30 ? (dx > 0 ? -1 : 1) : 1);
  };

  useEffect(() => {
    const stage = rootRef.current;
    if (!stage) return;

    const items = [...stage.querySelectorAll<HTMLElement>("[data-ws-item]")];
    const nEl = stage.querySelector<HTMLElement>("[data-ws-n]");
    const dots = [...stage.querySelectorAll<HTMLElement>("[data-ws-dot]")];
    const bars = [...stage.querySelectorAll<HTMLElement>("[data-ws-bar]")];
    const stageLi = [...stage.querySelectorAll<HTMLElement>("[data-ws-stage]")];
    const SEG = 3.2;

    /** 每个面板的蓝图描绘时间线（plot → build → live） */
    const makeArt = (item: HTMLElement) => {
      const art = item.querySelector<HTMLElement>(".ws__art");
      if (!art) return null;
      const tl = gsap.timeline({ paused: true, defaults: { ease: "power1.inOut" } });
      const draw = [...art.querySelectorAll<SVGPathElement>("[data-p-draw]")];
      const ins = [...art.querySelectorAll<SVGElement>("[data-p-in]")];
      const bDraw = [...art.querySelectorAll<SVGPathElement>("[data-b-draw]")];
      const bIn = [...art.querySelectorAll<SVGElement>("[data-b-in]")];
      const bWipe = [...art.querySelectorAll<SVGElement>("[data-b-wipe]")];
      const bClip = [...art.querySelectorAll<SVGElement>("[data-b-clip]")];
      const liveClip = art.querySelector<SVGElement>("[data-live-clip]");
      const scan = art.querySelector<SVGElement>("[data-live-scan]");

      if (draw.length) {
        tl.fromTo(draw, { attr: { "stroke-dashoffset": 1 } }, { attr: { "stroke-dashoffset": 0 }, duration: 0.75, stagger: 0.3, ease: "power2.inOut" }, 0);
      }
      if (ins.length) {
        tl.fromTo(ins, { opacity: 0 }, { opacity: 1, duration: 0.45, stagger: 0.15 }, 0.1);
      }
      if (bDraw.length) {
        // 线稿有上百条描边：错峰要压住，保证上线前画完
        tl.fromTo(bDraw, { attr: { "stroke-dashoffset": 1 } }, { attr: { "stroke-dashoffset": 0 }, duration: 0.5, stagger: 0.34 / bDraw.length, ease: "power2.inOut" }, 0.9);
      }
      bClip.forEach((c) => {
        const w = c.getAttribute("width") ?? "0";
        tl.fromTo(c, { attr: { width: 0 } }, { attr: { width: w }, duration: 0.9, ease: "power2.inOut" }, 1);
      });
      if (bWipe.length) {
        tl.fromTo(bWipe, { scaleX: 0 }, { scaleX: 1, transformOrigin: "0% 50%", duration: 0.6, stagger: 0.2, ease: "power2.inOut" }, 1.05);
      }
      if (bIn.length) {
        tl.fromTo(bIn, { opacity: 0 }, { opacity: 1, duration: 0.4, stagger: Math.min(0.05, 0.4 / bIn.length) }, 1);
      }
      // 揭幕必须在下一条的交叉淡出（i*SEG-0.8）之前收尾，否则成品层永远停在半暗状态
      if (liveClip) {
        tl.fromTo(liveClip, { attr: { width: 0 } }, { attr: { width: 800 }, duration: 0.58, ease: "power3.inOut" }, 1.78);
      }
      if (scan) {
        tl.fromTo(scan, { x: 0 }, { x: 800, duration: 0.58, ease: "power3.inOut" }, 1.78)
          .fromTo(scan, { opacity: 0 }, { opacity: 1, duration: 0.05, immediateRender: false }, 1.78)
          .to(scan, { opacity: 0, duration: 0.15 }, 2.22);
      }
      return tl;
    };

    const wide = gsap.matchMedia();

    wide.add("(min-width: 1024px) and (min-height: 600px)", () => {
      stage.classList.add("is-pinned");
      const count = items.length;
      const master = gsap.timeline({ defaults: { ease: "none" } });

      items.forEach((item, i) => {
        // 蓝图时间线作为子时间轴挂进主轴：滚动时与阶段条同一进度，不再各跑各的
        // 注意：GSAP 里暂停的子时间轴不会被父轴驱动，挂进主轴后必须放开
        const art = makeArt(item);
        if (art) {
          master.add(art, i * SEG);
          art.paused(false);
        }
        if (i > 0) {
          const prev = items[i - 1];
          const prevText = prev.querySelector<HTMLElement>(".ws__text");
          const prevArt = prev.querySelector<HTMLElement>(".ws__art");
          const curText = item.querySelector<HTMLElement>(".ws__text");
          const curArt = item.querySelector<HTMLElement>(".ws__art");
          const at = i * SEG - 0.8;
          master.fromTo(prevText, { opacity: 1, y: 0 }, { opacity: 0, y: -24, duration: 0.6, ease: "power2.in", immediateRender: false }, at)
            .fromTo(prevArt, { opacity: 1, scale: 1 }, { opacity: 0, scale: 0.97, duration: 0.7, ease: "power2.inOut", immediateRender: false }, at)
            .fromTo(curText, { opacity: 0, y: 32 }, { opacity: 1, y: 0, duration: 0.8, ease: "power3.out" }, at + 0.45)
            .fromTo(curArt, { opacity: 0, scale: 1.03 }, { opacity: 1, scale: 1, duration: 0.9, ease: "power2.out" }, at + 0.35);
        }
      });
      master.set({}, {}, (count - 1) * SEG + 3.6);

      const duration = master.duration();
      let lastIndex = -1;
      let lastStage = -1;

      /** 参数是主时间轴上的时间（不是进度）——参考站的 y() 同义 */
      const sync = (t: number) => {
        const index = Math.min(count - 1, Math.max(0, Math.floor((t + 0.3) / SEG)));
        const local = gsap.utils.clamp(0, 3, t - index * SEG);
        if (index !== lastIndex) {
          items.forEach((el, i) => el.toggleAttribute("data-current", i === index));
          dots.forEach((el, i) => el.toggleAttribute("data-on", i <= index));
          if (nEl) {
            const dir = index > lastIndex ? 1 : -1;
            gsap.timeline()
              .to(nEl, { yPercent: -40 * dir, opacity: 0, duration: 0.2, ease: "power2.in", overwrite: true })
              .add(() => {
                nEl.textContent = String(index + 1).padStart(2, "0");
              })
              .fromTo(nEl, { yPercent: 40 * dir, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.45, ease: "power3.out" });
          }
          lastIndex = index;
        }
        const stageIndex = Math.min(2, Math.floor(local));
        bars.forEach((bar, i) => {
          bar.style.setProperty("--p", String(gsap.utils.clamp(0, 1, local - i)));
        });
        if (stageIndex !== lastStage) {
          stageLi.forEach((el, i) => el.toggleAttribute("data-on", i === stageIndex));
          lastStage = stageIndex;
        }
      };

      const st = ScrollTrigger.create({
        trigger: stage,
        start: "top top+=88",
        end: () => "+=" + innerHeight * 1.6 * count,
        pin: true,
        scrub: true,
        animation: master,
        onUpdate: (self) => sync(self.progress * duration),
      });
      sync(0);

      return () => {
        stage.classList.remove("is-pinned");
        items.forEach((el) => el.removeAttribute("data-current"));
      };
    });

    // 窄屏：退化成普通滚动，逐个淡入
    wide.add("(max-width: 1023.98px), (max-height: 599.98px)", () => {
      items.forEach((item) => {
        const art = makeArt(item);
        ScrollTrigger.create({
          trigger: item.querySelector<HTMLElement>(".ws__art") ?? item,
          start: "top 85%",
          end: "bottom 30%",
          scrub: true,
          animation: art ?? undefined,
        });
      });
    });

    ScrollTrigger.sort();
    ScrollTrigger.refresh();

    return () => {
      wide.revert();
    };
  }, []);

  return (
    <section className="section wrap" id="work">
      <header className="section-head">
        <span className="note note--ink">[02] 精选作品</span>
        <span className="note">案例与现场记录</span>
      </header>
      <p className="work__intro lead" data-reveal="up">
        有些项目可以点名，有些不能——后者只讲它是怎么被做出来的，不讲它属于谁。
      </p>

      <div className="ws" ref={rootRef} data-work-stage>
        <div className="ws__count" aria-hidden="true">
          <span className="ws__n" data-ws-n style={{ display: "inline-block" }}>
            01
          </span>
          <span className="ws__of outline-text">/{String(WORK.length).padStart(2, "0")}</span>
        </div>

        {WORK.map((item, i) => (
          <div className="ws__item" data-ws-item={item.no} key={item.no}>
            <div className="ws__text">
              <div className="ws__meta note">
                <span className="note--accent">
                  {item.no} / {item.year}
                </span>
                <span>{item.stack.join(" · ")}</span>
              </div>
              <h3 className="ws__title h3">{item.title}</h3>
              <p className="ws__client note">{item.client}</p>
              <p className="ws__summary">{item.desc}</p>
              <p className="ws__state note" data-ws-state>
                {item.states[steps[i] ?? 0]}
              </p>
              <div className="ws__actions">
                {item.links.length > 1 ? (
                  <div className="ws__chips">
                    {item.links.map((l) => (
                      <a key={l.href} href={l.href} target="_blank" rel="noopener noreferrer" data-ws-link>
                        {l.label} ↗
                      </a>
                    ))}
                  </div>
                ) : (
                  <a
                    href={item.links[0]?.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn"
                    data-ws-link
                  >
                    {item.links[0]?.label} <span className="arrow" aria-hidden="true">↗</span>
                  </a>
                )}
                <a href="#contact" className="btn btn--ghost">
                  聊这个项目 <span className="arrow" aria-hidden="true">→</span>
                </a>
                <button
                  type="button"
                  className="btn btn--ghost btn--sm"
                  data-ws-next
                  onClick={() => bump(i, 1)}
                >
                  下一态 <span className="arrow" aria-hidden="true">→</span>
                </button>
                <button
                  type="button"
                  className="btn btn--ghost btn--sm"
                  data-ws-view
                  onClick={() => toggleView(i)}
                >
                  {views[i] === "live" ? "看蓝图" : "看成品"}
                </button>
              </div>
            </div>
            <div
              className="ws__art"
              aria-hidden="true"
              data-ws-art
              data-cursor="drag ↔"
              data-view={views[i]}
              onPointerDown={onDown(i)}
              onPointerUp={onUp(i)}
            >
              <WorkArt
                index={i}
                step={steps[i] ?? 0}
                spec={{
                  label: item.title,
                  title: item.client,
                  variant: item.variant,
                }}
              />
              <span className="ws__hint note">点击看细节 · 横向拖动翻页</span>
            </div>
          </div>
        ))}

        <div className="ws__stages note" aria-hidden="true">
          <ol>
            {STAGES.map((s, i) => (
              <li key={s} data-ws-stage>
                <span>0{i + 1}</span>
                <b>{s}</b>
                <i data-ws-bar />
              </li>
            ))}
          </ol>
          <div className="ws__rail">
            {WORK.map((item) => (
              <i key={item.no} data-ws-dot />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}