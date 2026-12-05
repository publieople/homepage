"use client";

import * as React from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { FileText, ExternalLink } from "lucide-react"

import { Button } from "@/components/ui/button"

type VendorModule = {
  __stub: boolean
  LiquidCallCta: React.ComponentType<{
    options?: { label?: string; disabled?: boolean; onAction?: (action: string) => void }
    className?: string
  }>
}

const CLASSIC_RESUME = "https://visiky.github.io/resume?user=publieople"
const GITHUB = "https://github.com/publieople"

// lucide 的 file-text 与 github 路径，用来替换组件里写死的星形与 X 图标
const ICONS: Record<string, string> = {
  star: `<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="M10 9H8"/><path d="M16 13H8"/><path d="M16 17H8"/>`,
  profile:
    `<path d="M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.4 5.4 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4"/><path d="M9 18c-4.51 2-5-2-7-2"/>`,
}

function Fallback() {
  return (
    <div className="mt-9 flex flex-wrap items-center justify-center gap-3">
      <Button asChild size="lg">
        <Link href="/resume">
          <FileText className="size-4 mr-2" />
          查看完整简历
        </Link>
      </Button>
      <Button asChild variant="outline" size="lg">
        <a href={CLASSIC_RESUME} target="_blank" rel="noreferrer">
          经典版
          <ExternalLink className="size-3 ml-2 opacity-60" />
        </a>
      </Button>
    </div>
  )
}

export function ResumeCta() {
  const router = useRouter()
  const hostRef = React.useRef<HTMLDivElement>(null)
  const wrapRef = React.useRef<HTMLDivElement>(null)
  const [near, setNear] = React.useState(false)
  const [mod, setMod] = React.useState<VendorModule | null>(null)
  // 液态效果靠指针贴边触发，触屏与窄屏（行宽固定 579px，缩放过小）改用普通按钮
  const [canLiquid, setCanLiquid] = React.useState(false)

  React.useEffect(() => {
    const mq = window.matchMedia("(hover: hover) and (pointer: fine) and (min-width: 768px)")
    const sync = () => setCanLiquid(mq.matches)
    sync()
    mq.addEventListener("change", sync)
    return () => mq.removeEventListener("change", sync)
  }, [])

  // 只有滚动到简历屏附近才去加载 210KB 的引擎，不拖慢首屏
  React.useEffect(() => {
    const node = wrapRef.current
    if (!node) return
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setNear(true)
          io.disconnect()
        }
      },
      { rootMargin: "600px 0px" }
    )
    io.observe(node)
    return () => io.disconnect()
  }, [])

  React.useEffect(() => {
    if (!near || mod || !canLiquid) return
    let alive = true
    import("@/vendor/liquid-cta")
      .then((m) => {
        if (alive) setMod(m as unknown as VendorModule)
      })
      .catch(() => {})
    return () => {
      alive = false
    }
  }, [near, mod, canLiquid])

  const onAction = React.useCallback(
    (action: string) => {
      if (action === "book") router.push("/resume/")
      else if (action === "highlights") window.open(CLASSIC_RESUME, "_blank", "noopener")
      else if (action === "profile") window.open(GITHUB, "_blank", "noopener")
    },
    [router]
  )

  const options = React.useMemo(
    () => ({ label: "查看完整简历", onAction }),
    [onAction]
  )

  // 组件在 shadow root 里渲染：图标写死在 markup 中，舞台默认 540px 高，
  // 挂载后要伸进 shadow 里换图标、压高度、清掉白色背景。
  React.useEffect(() => {
    if (!mod || mod.__stub) return
    let raf = 0
    let tries = 0
    const patch = () => {
      const host = hostRef.current
      if (!host) return
      const surface = host.querySelector<HTMLElement>("[data-motion-surface]")
      const root = surface?.shadowRoot
      if (!surface || !root) {
        if (tries++ < 180) raf = requestAnimationFrame(patch)
        return
      }
      if (surface.dataset.dsFit !== "1") {
        surface.dataset.dsFit = "1"
        surface.style.setProperty("--motion-height", "240px")
        surface.style.overflow = "visible"
        surface.style.height = "240px"
        surface.style.minHeight = "0"
        const style = document.createElement("style")
        style.textContent =
          ".motion-body,.stage{background:transparent!important}" +
        // Every wrapper on the way up must let the glow out: .motion-body keeps
        // overflow:hidden from the engine, and that is what printed the 579x240
        // rectangle the glow was clipped to.
        ".motion-frame,.motion-body,.stage{overflow:visible!important}" +
          ".stage{padding:0!important;height:240px!important}" +
          ".icon-btn{background-color:transparent!important;color:var(--foreground)!important;border-color:var(--border)!important}" +
          ".icon-btn:hover{background-color:color-mix(in oklab,var(--foreground) 8%,transparent)!important;border-color:color-mix(in oklab,var(--foreground) 30%,transparent)!important}" +
          ".icon-btn svg{width:18px;height:18px}" +
        // The canvas is 607x419 while the pill is 287x99, so on a light page its
        // rectangle shows as a faint frame around the glow. Fade the outer band
        // instead of drawing the whole buffer edge.
        // closest-side keeps the fade inside the buffer: a percentage size larger
        // than the box left the corners ~70% opaque, which read as a rectangle.
        ".liquid-canvas{-webkit-mask-image:radial-gradient(closest-side at 50% 50%,#000 58%,transparent 93%)!important;" +
        "mask-image:radial-gradient(closest-side at 50% 50%,#000 58%,transparent 93%)!important}" +
        // The engine draws a 2px purple ring at inset -6px for :focus-visible,
        // which reads as a stray outline on a pill that deforms. Keep a visible
        // focus cue, but make it thin, theme-aware and hugging the pill.
        ".liquid-btn:focus-visible::after{" +
        "inset:-2px!important;border-radius:9999px!important;" +
        "border:1px solid color-mix(in oklab,var(--foreground) 55%,transparent)!important" +
        "}" +
        ".liquid-btn:focus:not(:focus-visible)::after{content:none!important;border:0!important}"
        root.appendChild(style)
        window.dispatchEvent(new Event("resize"))
      }
      const star = root.getElementById("starBtn")
      const profile = root.getElementById("xBtn")
      if (!star || !profile) {
        if (tries++ < 180) raf = requestAnimationFrame(patch)
        return
      }
      const swap = (btn: HTMLButtonElement, key: keyof typeof ICONS, label: string) => {
        const svg = btn.querySelector("svg")
        if (!svg || svg.dataset.swapped === "1") return
        svg.dataset.swapped = "1"
        svg.setAttribute("viewBox", "0 0 24 24")
        svg.setAttribute("width", "20")
        svg.setAttribute("height", "20")
        svg.setAttribute("stroke-width", "1.7")
        svg.removeAttribute("fill")
        svg.setAttribute("fill", "none")
        svg.setAttribute("stroke", "currentColor")
        svg.setAttribute("stroke-linecap", "round")
        svg.setAttribute("stroke-linejoin", "round")
        svg.innerHTML = ICONS[key]
        btn.setAttribute("aria-label", label)
        btn.setAttribute("title", label)
      }
      swap(star as HTMLButtonElement, "star", "经典版简历")
      swap(profile as HTMLButtonElement, "profile", "GitHub")
    }
    raf = requestAnimationFrame(patch)
    return () => cancelAnimationFrame(raf)
  }, [mod])

  const live = canLiquid && mod && !mod.__stub ? mod.LiquidCallCta : null

  return (
    <div ref={wrapRef} className="resume-cta mt-4">
      {live ? (
        <div ref={hostRef} className="flex justify-center">
          {React.createElement(live, { options, className: "w-full max-w-[579px]" })}
        </div>
      ) : (
        <Fallback />
      )}
    </div>
  )
}