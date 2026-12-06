# Publieople Homepage

Personal homepage for 人民公仆 (Publieople).
**URL:** [www.for-people.cn](https://www.for-people.cn)
**Repo:** github.com/publieople/homepage
**Deploy:** GitHub Pages (push to main → Actions → gh-pages)

## Tech Stack
- Next.js 16 (App Router, TypeScript), `output: "export"` (static)
- Tailwind CSS v4
- shadcn/ui (new-york style) + magicui
- framer-motion
- **Fonts:** Archivo (heading), Space Grotesk (body), Geist Mono (等宽) — via next/font/google
- **Icons:** @lobehub/icons (brand), @icons-pack/react-simple-icons, lucide-react

## Project Structure
```
src/
├── app/                     # Next.js App Router
│   └── globals.css          # Theme CSS variables + Tailwind config
├── components/
│   ├── sections/            # Page sections (hero, about, projects, blog, etc.)
│   └── ui/                  # shadcn/ui + magicui components
├── hooks/                   # Custom hooks (use-theme, etc.)
└── ...
```

## Section Status

| Section | Status | Key Features |
|---------|--------|-------------|
| **Hero** | ✅ Done | Particles, OrbitingCircles (x2 rings), TypingAnimation, parallax fade-out on scroll, 3D orbit mouse tilt |
| **About** | ✅ Done | Lucide icons, 3D Tilt cards, animated counters (27 文章 / 8 人团队 / 53 仓库) |
| **Projects** | ✅ Done | BentoGrid layout, hover effects |
| **Blog** | ✅ Done | Horizontal scroll-snap cards, 发布日期 + 构建期下载的封面 |
| **Resume** | ✅ Done | 4-card summary + in-site page `/resume/`, external classic resume link |
| **Contact** | ✅ Done | Big cards, icon bouncing, brand color bleed, SiBilibili, SiGithub |
| **SectionNav** | ✅ Done | Right-side nav with IntersectionObserver active tracking |
| **Paging** | ✅ Done | Swiper vertical paging (`src/components/page-pager.tsx`) on hover-capable desktop ≥ 1024×860: one wheel notch / ^v / PageDown moves exactly one screen |
| **Scroll snap (fallback)** | ✅ Done | Flow mode for touch, narrow and short windows: six screens, CSS-only `scroll-snap-type: y proximity` on `html[data-snap=on]`; tail screens size to content; `SnapGuard` turns snapping off only when a pinned stack screen overflows or viewport < 768px |
| **Favicon / OG** | ✅ Done | `logo.svg` + generated png/ico set, `public/og.png` 1200×630 |
| **Theme Toggle** | ✅ Done | Dark/light mode, view-transition clip animation |

## Deployment
- Workflow: `.github/workflows/deploy.yml` — runs on push to main
- `next.config.ts`: `output: "export"`, images unoptimized
- Pushes to GitHub Pages automatically
- Domain: www.for-people.cn (Cloudflare DNS, proxied=off)

## Design Conventions
- **Always use these font weights:** 300 (light) as signature weight
- **No purple gradient titles** (user dislikes)
- **Prioritize motion/interaction** over static decoration (user values: MagicCard tilt, TypingAnimation, 打字机, scroll-parallax = 惊艳; static visual tweaks = 看不出什么)
- **Prefer magicui components** over custom CSS for effects
- Section transitions: About (fade-up), Projects (slide-left), Blog (slide-right), Contact (scale-in)
- Snapping: each section is `.snap-screen` (100dvh, `scroll-snap-align: start`); the hero/about/projects stack is `.snap-stack` with height = 3 × 100dvh. Never add snapping to a `div` — the scroll container is `documentElement`
- Snapping is `scroll-snap-type: y proximity` (not mandatory): a half-screen stop stays legal, so keyboard paging and `scrollIntoView` land on snap points instead of being yanked back
- SnapGuard (mounted in `page.tsx`) only measures the pinned stack screens (`.snap-stack > .snap-screen`): if one outgrows the viewport it switches snapping off and un-pins the stack. Tail screens (blog/resume/contact) may grow and simply scroll
- `KeyboardPager` (`src/components/keyboard-pager.tsx`) turns PageDown/PageUp/Space/Home/End into one-section-at-a-time jumps, measured from the `.snap-marker` spans and the tail screens, because sticky screens cannot be measured by viewport rect
- The hero compresses itself under `max-height: 820px` (`#hero .hero-content` / `.hero-hint` in `globals.css`) so a 1280×720 window still fills exactly one screen and snapping stays on
- Inside `.snap-stack` the snap points come from invisible `.snap-marker` spans (one per screen, parked at `i / height`%), **not** from the screens themselves: the three screens are `position: sticky`, and once pinned they all report the same visual position, so their snap areas collapse into one and scrolling up cannot return through them. Do not re-add `scroll-snap-align` to stack screens.
- `PagePager` decides once per resize: fine pointer + ≥ 1024px wide + ≥ 860px tall → Swiper paging (`html[data-pager=on]`), otherwise the old flow layout with snapping and `KeyboardPager`. It also drops back to flow if any screen's in-flow content is taller than the viewport (`window.__pagerOverflow` holds the measurements)
- Pager navigation is push-only: header links and the right-side dots dispatch `window.dispatchEvent(new CustomEvent("pager:go", { detail: { id } }))` and mirror the hash with `history.replaceState`. Do **not** write `location.hash` in pager mode — the browser then scrolls the `overflow:hidden` Swiper container by itself and the page lands one screen past the target. Swiper's own `HashNavigation` module has the same off-by-one and is deliberately not loaded
- Slides are transparent and the page background continues behind them, so use plain vertical paging, not `effect="cards"`: a deck stacks neighbouring slides on top of each other and every screen shows through
- `.page-swiper` is `100dvh` but `.swiper-wrapper` must keep its natural height; setting the wrapper to one viewport piles every slide at the top
- The footer renders inside the last (contact) slide, not as its own screen
- Blog cards are generated, not hand-written: `scripts/sync-blog.mjs` (run by `prebuild`/`predev`) reads `https://blog.for-people.cn/api/rss`, converts `~` to `—`, downloads each post's `og:image` into `public/blog-covers/`, and writes `src/data/blog-posts.json`. The section then re-fetches the same RSS in the browser (the feed sends `Access-Control-Allow-Origin: *`) so a new post appears without waiting for a rebuild; covers for brand-new posts fall back to a gradient placeholder until the next build. The deploy workflow also runs on a daily cron for that reason.
- `AmbientBackground` (`src/components/ambient-background.tsx`) is Magic UI `FlickeringGrid` (`src/components/ui/flickering-grid.tsx`, vendored) over one soft radial wash. It must stay `position: fixed` and hear nothing from the pager — the pager translates a container, so a layer inside it would slide. Do not re-add a per-section dot grid: the hero used to have its own and the two stacked into a visibly denser screen.
- The liquid CTA glow gets clipped twice by the engine: `.motion-body` (not just `.stage`) keeps `overflow:hidden`, which prints a visible 579×240 box around the glow, and the 607×419 canvas bleeds past the 287×99 pill. `resume-cta.tsx` therefore releases overflow on `.motion-frame`, `.motion-body` **and** `.stage`, masks the canvas with `radial-gradient(closest-side …)` (a percentage larger than the box leaves the corners ~70% opaque and still looks like a frame), and rewrites `:focus-visible::after` to a 1px theme-aware line
- Each section uses `#<section-id>` anchors for SectionNav
- Contact icon sourcing priority: (1) @lobehub/icons, (2) @icons-pack/react-simple-icons, (3) official SVG, (4) lucide

## Pending / Roadmap
- **apex 域名**：`https://for-people.cn` 无证书（Pages 证书只签 `www`）；要么在 Cloudflare 做 301 → www，要么把 apex 加到 Pages 自定义域名
- Projects: add image preview hover on cards
- Live data integration (GitHub stars, blog count)
- Additional theme (Linear?)

## Maintenance Map
内容改哪里见 `README.md` 的「内容维护」表。改完 `git push` 到 `main` 即触发 Actions 自动发布（约 1–2 分钟）。

## Commands
- `npm run dev` — Development server (localhost:3000)
- `npm run build` — Production build (outputs to ./out/)
- `npx shadcn@latest add <component>` — Add shadcn component
- `git add -A && git commit -m "..." && git push` — Deploy (triggers Actions)

## WSL Dev Environment
- Filesystem: E:\Documents\deepseek-harness\default-workspace\sites\homepage（当前工作副本）
- HTTP proxy: http://127.0.0.1:7890
- curl localhost: `--noproxy '*'`
- HF mirror: `HF_ENDPOINT=https://hf-mirror.com`
- Windows host: /mnt/c/Users/publieople/

## Related Documents
- `README.md` — Project overview
- `LICENSE` — MIT

## Relevant Skills (load with skill_view)

### Frontend / UI
| Skill | 用途 |
|-------|------|
| `shadcn-magicui-development` | shadcn/ui + magicui 组件组装与配置 |
| `shadcn-homepage-effects` | 3D tilt, typing animation, noise texture 等交互特效 |
| `homepage-design` | 个人主页重设计（参考模板与模式） |
| `popular-web-designs` | Stripe/Linear/Vercel 等 54 个设计系统参考 |
| `claude-design` | 一次性 HTML 设计原型 |

### 工作流 (已安装)
| Skill | 用途 |
|-------|------|
| `comet` + `comet-*` | 5 阶段状态机管线（open→design→build→verify→archive） |
| `openspec-*` | OpenSpec 变更管理（propose/explore/apply-change/archive） |
| `superpowers/brainstorming` | 创意构思阶段必用 |
| `superpowers/executing-plans` | 有计划时按步骤执行 |
| `superpowers/verification-before-completion` | 交付前验证清单 |
| `superpowers/writing-skills` | 创建/更新 skill 时用 |