"use client";

import { useEffect, useRef } from "react";
import { Terrain } from "./terrain";
import { MACHINE_LINE } from "@/data/content";

export function Hero() {
  const machineRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    // 机器行：SSR 已渲染完整文案，动效层（Motion）负责逐词浮现。
    // 没有 JS 时直接显示全文。
    if (machineRef.current) machineRef.current.textContent = MACHINE_LINE;
  }, []);

  return (
    <section className="hero wrap" id="top" data-hero>
      <Terrain />

      <div className="hero__top note">
        <span>人民公仆 · AI 应用工程 / 技术负责人</span>
        <span className="hide-sm">基地 · 上海 · 31.2° N, 121.5° E</span>
        <span>接新活</span>
      </div>

      <h1 className="hero__title">
        <span className="hero__human display" data-hero-human data-bp="h1.human">
          为人民服务
        </span>
        <span className="hero__machine h2" ref={machineRef} data-hero-generate data-bp="h1.machine">
          {MACHINE_LINE}
        </span>
      </h1>

      <div className="hero__notes">
        <p className="note" data-hero-fade>
          <span className="note--accent">●</span> 人 · 手写
        </p>
        <p className="note" data-hero-fade>
          <span className="note--accent">◆</span> 机器 · 已生成 ·{" "}
          <span data-gen-tokens>17</span> tokens · <span data-gen-ms>1840</span> ms
        </p>
        <p className="note hero__terrain" aria-hidden="true" data-hero-fade>
          <span className="note--accent">▲</span> 地形 · 移动指针抬起难处
        </p>
      </div>

      <div className="hero__foot">
        <p className="hero__intro lead" data-hero-fade data-bp="p.lead">
          写 DSH 插件与 Agent 工具链，把模型接进业务，做能自己跑起来的个人产品。
        </p>
        <div className="hero__ctas" data-hero-fade data-bp="nav.cta">
          <a href="#contact" className="btn">
            把难题发给我 <span className="arrow">→</span>
          </a>
          <a href="#work" className="btn btn--ghost">
            看作品
          </a>
        </div>
      </div>
    </section>
  );
}