"use client";

import { useEffect, useRef, useState } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { WORK, type Work as WorkItem } from "@/data/content";
import { MuseumCard } from "./cards/museum-card";
import { OneFeedCard } from "./cards/onefeed-card";
import { StrokeflowCard } from "./cards/strokeflow-card";
import { IndexCard, MORE, REPO_TOTAL } from "./cards/index-card";

const CARDS: Record<WorkItem["variant"], typeof MuseumCard> = {
  museum: MuseumCard,
  onefeed: OneFeedCard,
  strokeflow: StrokeflowCard,
};
const TABS = [...WORK.map((w) => w.title), "更多项目"];
const TOTAL = String(TABS.length).padStart(2, "0");

/** 每一屏占的时间，和最后一屏停留的时间（时间轴单位，见 VH_PER_UNIT） */
const SEG = 3;
const LAST = 1.8;
const VH_PER_UNIT = 0.45;
const DURATION = (TABS.length - 1) * SEG + LAST;

const SVG = "http://www.w3.org/2000/svg";

/** 按卡片里 [data-wire] 元素的真实位置画线框；描到哪由 --d 决定，随时可以重画 */
function buildWire(art: HTMLElement) {
  const svg = art.querySelector<SVGSVGElement>(".ws__wire");
  if (!svg) return;
  const base = art.getBoundingClientRect();
  svg.replaceChildren();
  art.querySelectorAll<HTMLElement>("[data-wire]").forEach((el) => {
    const r = el.getBoundingClientRect();
    if (!r.width || !r.height) return;
    const x = r.left - base.left;
    const y = r.top - base.top;
    if (y + r.height > base.height + 1) return;
    const rect = document.createElementNS(SVG, "rect");
    for (const [k, v] of Object.entries({ x, y, width: r.width, height: r.height, rx: 3, pathLength: 1 })) {
      rect.setAttribute(k, String(v));
    }
    svg.append(rect);
    // 不带名字的 data-wire，React 会写成 "true"
    if (el.dataset.wire && el.dataset.wire !== "true") {
      const label = document.createElementNS(SVG, "text");
      label.setAttribute("x", String(x));
      label.setAttribute("y", String(y - 7));
      label.textContent = `${el.dataset.wire} · ${Math.round(r.width)}×${Math.round(r.height)}`;
      svg.append(label);
    }
  });
  svg.querySelectorAll("rect").forEach((rect, i, all) => rect.style.setProperty("--k", String(i / all.length)));
}

export function Work() {
  const rootRef = useRef<HTMLDivElement>(null);
  const jumpRef = useRef<(i: number) => void>(() => {});
  const [current, setCurrent] = useState(0);
  const [pinned, setPinned] = useState(false);
  const [seen, setSeen] = useState<boolean[]>(() => TABS.map(() => false));
  const [picked, setPicked] = useState(0);

  /* 卡片不在视口里时停掉它的动画和定时器 */
  useEffect(() => {
    const arts = [...(rootRef.current?.querySelectorAll<HTMLElement>(".ws__art") ?? [])];
    const io = new IntersectionObserver(
      (entries) =>
        setSeen((prev) => {
          const next = [...prev];
          for (const e of entries) next[arts.indexOf(e.target as HTMLElement)] = e.isIntersecting;
          return next;
        }),
      { threshold: 0.15 },
    );
    arts.forEach((a) => io.observe(a));
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    const stage = rootRef.current;
    if (!stage) return;
    const items = [...stage.querySelectorAll<HTMLElement>("[data-ws-item]")];
    const nEl = stage.querySelector<HTMLElement>("[data-ws-n]");
    const bars = [...stage.querySelectorAll<HTMLElement>("[data-ws-bar]")];
    const arts = [...stage.querySelectorAll<HTMLElement>(".ws__art")];
    const mm = gsap.matchMedia();

    const rebuild = () => arts.forEach(buildWire);
    let timer = 0;
    const ro = new ResizeObserver(() => {
      window.clearTimeout(timer);
      timer = window.setTimeout(rebuild, 120);
    });
    arts.forEach((a) => ro.observe(a));

    /** 线框描出来 */
    const draw = (art: HTMLElement) =>
      gsap.timeline().fromTo(art, { "--d": 0 }, { "--d": 1, duration: 0.5, ease: "power1.inOut" }, 0);
    /** 成品从左往右揭开 */
    const wipe = (art: HTMLElement) =>
      gsap.timeline().fromTo(art, { "--w": 0 }, { "--w": 1, duration: 0.45, ease: "power2.inOut" }, 0);

    mm.add("(min-width: 1024px) and (min-height: 600px) and (prefers-reduced-motion: no-preference)", () => {
      stage.classList.add("is-pinned");
      setPinned(true);
      const master = gsap.timeline({ defaults: { ease: "none" } });

      items.forEach((item, i) => {
        const at = i * SEG;
        const text = item.querySelector<HTMLElement>(".ws__text")!;
        const art = item.querySelector<HTMLElement>(".ws__art")!;
        const rows = item.querySelectorAll<HTMLElement>("[data-row]");
        const plain = rows.length > 0;

        if (i === 0) {
          // 第一张的线框在滚进来的路上就画好，停住时直接揭开
          ScrollTrigger.create({ trigger: stage, start: "top 85%", end: "top top+=88", scrub: true, animation: draw(art) });
          master.add(wipe(art), 0);
        } else {
          const prev = items[i - 1];
          const prevText = prev.querySelector<HTMLElement>(".ws__text");
          const prevArt = prev.querySelector<HTMLElement>(".ws__art");
          master
            .fromTo(prevText, { autoAlpha: 1, y: 0 }, { autoAlpha: 0, y: -24, duration: 0.3, ease: "power2.in", immediateRender: false }, at - 0.5)
            .fromTo(prevArt, { autoAlpha: 1 }, { autoAlpha: 0, duration: 0.3, ease: "power1.in", immediateRender: false }, at - 0.5)
            .fromTo(text, { autoAlpha: 0, y: 32 }, { autoAlpha: 1, y: 0, duration: 0.4, ease: "power3.out" }, at - 0.2)
            .fromTo(art, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.25 }, at - 0.25);
          if (plain) {
            master.fromTo(rows, { opacity: 0, y: 28 }, { opacity: 1, y: 0, duration: 0.3, stagger: 0.03, ease: "power3.out" }, at - 0.2);
          } else {
            master.add(draw(art), at - 0.15).add(wipe(art), at + 0.35);
          }
        }
      });
      master.set({}, {}, DURATION);

      let last = -1;
      const sync = (t: number) => {
        const index = gsap.utils.clamp(0, items.length - 1, Math.floor((t + 0.3) / SEG));
        bars.forEach((bar, i) => {
          const span = i === items.length - 1 ? LAST : SEG;
          bar.style.setProperty("--p", String(gsap.utils.clamp(0, 1, (t - i * SEG) / span)));
        });
        if (index === last) return;
        if (nEl && last !== -1) {
          const dir = index > last ? 1 : -1;
          gsap
            .timeline()
            .to(nEl, { yPercent: -40 * dir, opacity: 0, duration: 0.2, ease: "power2.in", overwrite: true })
            .add(() => {
              nEl.textContent = String(index + 1).padStart(2, "0");
            })
            .fromTo(nEl, { yPercent: 40 * dir, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.45, ease: "power3.out" });
        }
        last = index;
        setCurrent(index);
        rebuild();
      };

      const st = ScrollTrigger.create({
        trigger: stage,
        start: "top top+=88",
        end: () => "+=" + innerHeight * VH_PER_UNIT * DURATION,
        pin: true,
        scrub: true,
        animation: master,
        onUpdate: (self) => sync(self.progress * DURATION),
      });
      sync(st.progress * DURATION);

      jumpRef.current = (i) => {
        const t = i * SEG + (i === items.length - 1 ? 0.7 : 1.1);
        window.scrollTo({ top: st.start + ((st.end - st.start) * t) / DURATION, behavior: "smooth" });
      };

      return () => {
        stage.classList.remove("is-pinned");
        setPinned(false);
      };
    });

    // 窄屏：普通滚动，每张各自揭开
    mm.add("((max-width: 1023.98px) or (max-height: 599.98px)) and (prefers-reduced-motion: no-preference)", () => {
      items.forEach((item) => {
        const art = item.querySelector<HTMLElement>(".ws__art")!;
        if (item.querySelector("[data-row]")) return;
        ScrollTrigger.create({
          trigger: art,
          start: "top 85%",
          end: "top 40%",
          scrub: true,
          animation: gsap.timeline().add(draw(art), 0).add(wipe(art), 0.4),
        });
      });
    });

    ScrollTrigger.sort();
    ScrollTrigger.refresh();
    return () => {
      ro.disconnect();
      window.clearTimeout(timer);
      mm.revert();
    };
  }, []);

  const more = MORE[picked];

  return (
    <section className="section wrap" id="work">
      <header className="section-head">
        <span className="note note--ink">[02] 精选作品</span>
        <span className="note">案例与现场记录</span>
      </header>
      <p className="work__intro lead" data-reveal="up">
        有些项目可以点名，有些不能——后者只讲它是怎么被做出来的，不讲它属于谁。
      </p>

      <div className="ws" ref={rootRef}>
        <div className="ws__count" aria-hidden="true">
          <span className="ws__n" data-ws-n>
            01
          </span>
          <span className="ws__of outline-text">/{TOTAL}</span>
        </div>

        {WORK.map((item, i) => {
          const Card = CARDS[item.variant];
          return (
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
                <div className="ws__actions">
                  {item.links.map((l, k) => (
                    <a
                      key={l.href}
                      href={l.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={k ? "btn btn--ghost" : "btn"}
                    >
                      {l.label} <span className="arrow" aria-hidden="true">↗</span>
                    </a>
                  ))}
                  <a href="#contact" className="btn btn--ghost">
                    聊这个项目 <span className="arrow" aria-hidden="true">→</span>
                  </a>
                </div>
                <p className="ws__hint note">{item.hint}</p>
              </div>
              <div className="ws__art">
                <svg className="ws__wire" aria-hidden="true" />
                <div className="ws__live">
                  <Card active={seen[i] && (!pinned || current === i)} />
                </div>
                <i className="ws__scan" aria-hidden="true" />
              </div>
            </div>
          );
        })}

        <div className="ws__item ws__item--index" data-ws-item={TOTAL}>
          <div className="ws__text">
            <div className="ws__meta note">
              <span className="note--accent">{TOTAL} / 更多项目</span>
              <span>按最近更新</span>
            </div>
            <div className="ws__pick" key={more.name}>
              <h3 className="ws__title h3">{more.title}</h3>
              <p className="ws__client note">publieople/{more.name}</p>
              <p className="ws__summary">{more.desc}</p>
            </div>
            <div className="ws__actions">
              <a href={more.site ?? more.url} target="_blank" rel="noopener noreferrer" className="btn ws__open">
                {more.site ? "打开网站" : "查看仓库"} <span className="arrow" aria-hidden="true">↗</span>
              </a>
              <a
                href="https://github.com/publieople?tab=repositories&type=source"
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn--ghost"
              >
                全部 {REPO_TOTAL} 个仓库 <span className="arrow" aria-hidden="true">↗</span>
              </a>
            </div>
          </div>
          <div className="ws__art ws__art--plain">
            <IndexCard selected={picked} onSelect={setPicked} />
          </div>
        </div>

        <nav className="ws__tabs" aria-label="切换作品">
          {TABS.map((t, i) => (
            <button
              key={t}
              type="button"
              aria-current={i === current ? true : undefined}
              onClick={() => jumpRef.current(i)}
            >
              <i data-ws-bar aria-hidden="true" />
              <span className="note" aria-hidden="true">0{i + 1}</span>
              <b>{t}</b>
            </button>
          ))}
        </nav>
      </div>
    </section>
  );
}
