# pier-replica

按 [piergorelli.com](https://piergorelli.com/) 的视觉语言与全部动效复刻的个人主页原型，
内容替换为「人民公仆 / Publieople」的真实信息。

**独立项目，不改动 `homepage` / `pubrepo` 仓库。**

## 运行

```bash
npm install
npm run dev -- --port 3411   # http://localhost:3411
npm run build                 # 静态产物在 out/
npm run sync                  # 只同步 GitHub 和博客的数据
```

## 自动更新

`dev` / `build` 前会同步 GitHub 和博客，线上每天早上 6 点（上海）自动重新发布一次。
取不到数据时沿用上一次的快照，构建不会失败。本机同步 GitHub 借用已登录的 `gh`，或设 `GITHUB_TOKEN`。

- **更多项目**（作品区第四屏）：公开、不是 fork、没归档、写了简介的仓库自动出现，取最近更新的 12 个。
  名字取 README 一级标题，介绍取仓库简介；不想展示就给仓库加 `hide-home` 标签。
- **展台里的 3 个作品**：手写在 `src/data/content.ts` 的 `WORK`，每个配一张 `src/components/cards/` 里的卡片；列在这里的仓库不会在「更多项目」里重复。
- **数字**：文章数和自有仓库数（不含 fork）自动统计，其余数字仍是手写。
- 仓库连续 60 天没有提交时 GitHub 会停掉定时任务，到 Actions 页面重新启用即可。

## 自检

无头 Chrome + CDP，84 条断言（WebGL 上下文、光标、GSAP/Lenis 接管、蓝图层、⌥G 栅格、
主题扩散时长、展台条目数、中文分词、reveal 可见性、步骤右栏、能力域无分隔线、
蓝图框对位与淡色、标题框纵向贴字、页面切换遮罩与计数推进、页脚设计参考、
导航编号、博客链接走遮罩且同标签跳转、浏览器还原后遮罩复位、
无中文孤字、390/720p 无横向溢出、无控制台报错）：

「无控制台报错」同时收 `Runtime.exceptionThrown`、资源级 error 和 `console.error`——
React 19 的告警（脚本标签 / hydration 不一致）走的是 `console.error`，不收就会漏。

```bash
npm run dev -- --port 3411    # 自检固定连 127.0.0.1:3411
node .selfcheck.mjs            # 84/84 PASS
```

## 参考站技术栈（逆向结论）

参考站是 **Astro 5 + Tailwind 4** 静态站（Netlify 托管），动效层为：

| 层 | 实际实现 |
|---|---|
| 框架 | Astro 5 + `ClientRouter`（View Transitions） |
| 动效 | **GSAP 3**：ScrollTrigger + SplitText + `quickTo` + `gsap.context` |
| 滚动 | **Lenis**：`duration 1.15`，`lenis.on("scroll", ScrollTrigger.update)`，`gsap.ticker` 驱动 raf |
| 地形 | **裸 WebGL2**，全屏三角形 + 片元着色器，**不是 three.js** |
| 其它 | DOM 自定义光标、动态注入的蓝图层、命令面板、⌥G 栅格叠加层 |

因此真 3D 地形不需要引入 3D 依赖；本项目用 WebGL2 逐字移植参考站的着色器。

## 结构

```
src/
├── app/
│   ├── layout.tsx        字体（Geist / Geist Mono）+ 主题预置脚本 + metadata
│   ├── page.tsx          页面装配
│   ├── globals.css       全部设计令牌与样式（35.2KB）
│   └── icon.svg          favicon
├── components/
│   ├── terrain.tsx       WebGL2 等高线地形 + 指针隆起
│   ├── motion.tsx        GSAP + Lenis 动效引擎（hero 开场、揭示、wireframe、展台）
│   ├── cursor.tsx        十字准线 + 方形游标 + 坐标读数 + 磁吸按钮
│   ├── grid-overlay.tsx  ⌥G 栅格叠加层
│   ├── hero.tsx          首屏 + 机器行逐词生成
│   ├── manifesto.tsx     描边字 ↔ 实心字 clip-path 填充
│   ├── work.tsx          pinned 作品展台
│   ├── cards/            作品区四张互动卡片（第四张是自动更新的目录）
│   ├── capabilities.tsx  四个能力域（人 / 民 / 公 / 仆）
│   ├── about.tsx         简历事实 + 四步流程（左栏步骤 / 右栏产出清单）
│   ├── blog.tsx          写作列表
│   ├── cta.tsx           下一步
│   ├── site-header.tsx   编号导航 + 刻度尺进度 + ⌘K 命令面板
│   ├── transition.tsx    页面切换遮罩 cover/reveal + 博客外链同标签跳转
│   ├── theme-script.tsx  主题预置脚本（useServerInsertedHTML 注进 head）
│   ├── site-footer.tsx   制图标题栏式 footer
│   ├── theme-toggle.tsx  明暗扩散切换
│   ├── preloader.tsx     monogram 描边预加载器
│   ├── monogram.tsx      PO 标志
│   └── rail.tsx          右侧竖排栏
└── data/content.ts       全部文案与数据
```

## 关键实现

### 等高线地形（`terrain.tsx`）

参考站的地形是 WebGL2 片元着色器，本项目逐字移植其数学：

- `uv = gl_FragCoord.xy / uRes.y`（按高度归一化），`m = uMouse / uRes.y`
- 指针处高斯隆起：`bump = exp(-d*d*5.0) * uPull`，等高线被顶开成山体
- `h = fbm(uv*1.35 + vec2(uTime*0.018, uTime*0.011)) + bump*0.55`（5 阶 fBm）
- `k = h*18.0`；`minor = contour(k,1.2)`，`major = contour(k/5.0,2.0)`（`fwidth` 抗锯齿）
- 染色：`a = (minor*0.34 + major*0.62 + bump*minor*0.5 + band*bump*0.10) * vignette`
- 指针停下后 `idleUntil` 衰减使时间轴减速；DPR 上限 1.5

指针事件挂在 `[data-hero]`（`host` 是 `pointer-events:none`），坐标按 canvas 区域换算，
`ty = (rect.bottom - clientY) * dpr`（WebGL 原点在左下）。

### 动效（`motion.tsx`）

- hero 开场：蓝图层 guides 展开（`expo.inOut`）→ boxes 淡入 → 标签 scramble
  → `SplitText` type:"lines" mask:"lines" + `--fill` 0→1（描边→实心）
  → 机器行 type:"words" 逐词 blur(8px)→0 + caret + tokens/ms 计数 → 蓝图层收起
- 揭示：`[data-reveal="up"]` 用 `ScrollTrigger.batch`，y 48→0，`power3.out`；
  `[data-reveal="lines"]` 用 SplitText lines yPercent 110→0
- `[data-wireframe]`：scrub `clipPath: inset(...)` 从左到右展开
- `[data-draw]`：scrub scaleX 0→1；`[data-parallax]`：yPercent 双向 scrub
- 作品区：ScrollTrigger pin + scrub，四屏，每屏先描线框再揭开成品，计数器与底部标签同步

### 外链跳转（`transition.tsx`）

站内跳转（`a[href^="#"]`）与博客外链（`blog.for-people.cn`）共用同一套 `.pt` 遮罩：

- 站内：`cover()` → 换 hash / 滚动 → `reveal()`。
- 博客：`cover()` → **当前标签**跳转（不再 `target="_blank"`）→ 不揭开（页面即将离开）；
  跳转若被取消，`pagehide` 没触发就在 1.5s 后 `reveal()`，别把页面盖死。
- 从博客按浏览器返回时页面由 bfcache 还原，遮罩会停在盖住的状态 → 监听 `pageshow` 的
  `e.persisted`，命中就 `reset()`：`gsap.set` 同步复位，不依赖被冻结的 ticker。
  `reset()` 同时 kill 掉遮罩时间线 → 待执行的 `location.href` 不会执行，页面留在原地。

### 主题预置脚本（`theme-script.tsx`）

首次绘制前要给 `<html>` 打上 `data-theme` / `data-accent`，否则选了亮色的用户会先闪一帧暗色。
脚本用 Next 的 `useServerInsertedHTML` 注入 SSR 的 HTML 流，也就是 **React 组件树之外**：
浏览器照样在 hydration 前执行（不闪），而 React 19 客户端永远不会创建这个 `<script>`——
直接写在 layout 的 `<head>` 里的话，客户端一旦重建组件树（hydration 失败时）就会报
"Encountered a script tag while rendering React component"。静态导出同样有效：
脚本会进构建产物的 `index.html`。

### dev 模式幂等（React StrictMode）

App Router 默认开 StrictMode，dev 下 effect 会「挂载 → 卸载 → 挂载」跑两遍，三处必须幂等：

- `terrain.tsx`：卸载时**不能** `WEBGL_lose_context.loseContext()`——第二次挂载时
  `getContext("webgl2")` 拿回的是同一个已丢失的 context，着色器链接必失败，整块地形消失。
  改为显式 `deleteBuffer` / `deleteProgram` 释放资源。
- `motion.tsx`：卸载时置 `disposed`，待执行的 `run()`（蓝图层 / SplitText / `--fill`）作废。
  否则会画出两层蓝图、标题描边卡在中途、`[data-hero-fade]` 停在 opacity 0。
- `theme-toggle.tsx`：`transition.ready` / `transition.finished` 在过渡被跳过时会 reject，
  不接住就是 unhandled rejection（dev 下直接报错）。

### 中文排版适配

参考站是英文站，中文必须改（用 `:lang(zh)` 覆盖，不动原 class 值）：

| 项 | 参考站 | 本项目 |
|---|---|---|
| `.display` 行距 | `.86` | `1.02` |
| `.h1/.h2` 行距 | `.9/.95` | `1.02` |
| 字距 | `-.055em` | `-.02em` |
| `.lead` 行距 | — | `1.5`（字距 0） |

中文是全角方块字，照抄拉丁文的行距会上下压字、负字距会挤成一团。

中文分词：SplitText 的 `type:"words"` 按空格切，中文无效 → 自写 `splitChinese()`
（先按中文标点断句，再按 5 字切片），判定用 `/[\u4e00-\u9fff]/` 而非 `/\s/`
（文案里有 "AI 应用" 带空格）。

### 12 列网格

所有区块用 `repeat(12, minmax(0,1fr))`。
嵌套网格的子项必须显式 `grid-column:1/-1`（如 `.service`），
否则会被当成单个 grid item 挤进 1/12 宽。

## 与参考站的差异

- **只有内容与中文排版**：布局、动效时间轴、配色、着色器数学基本与参考站一致（页头导航的悬停效果除外，见下）。
- 入场蓝图层改为**等预加载器揭开后再开画**（延迟 2.2s）：原实现 0.45s 就开画，画引导线、出框的
  全过程被压在预加载器底下，用户只看到已经画好的框。参考站蓝图保持到 7.5s 才移除，本站保持到约 7s。
- 参考站是 Astro 多页 + View Transitions；本项目是 Next.js 单页，**页面切换遮罩改为由页内跳转触发**
  （单页站没有路由切换）：点导航 → 遮罩盖住（列栅格升起 + 引导线 + monogram 描线 + 计数 0→100%）
  → 内容跳转 → 遮罩揭开。遮罩本体（`.pt`）按参考站 `chunks/transition.*.js` 的 `cover()/reveal()` 逐条移植。
- 作品区线框按卡片里 `[data-wire]` 元素的真实位置生成；卡片是可操作的演示，非项目截图。
- 命令面板只做了跳转列表，参考站有更完整的搜索。
- **页头导航悬停**：参考站是「文字上浮、强调色副本从下接住」的滚动效果，意义不明确，
  且旧实现会把文字滚出 `overflow` 盒直接消失。本站改成「编号与标签同时变强调色 +
  一条 1px 强调色短横线从左扫出」，文字完全不做位移。
- **[03] 能力域条目之间不画分隔线**：参考站每个 `.service` 有 `border-top`，墨带漫过时那条线
  会横切墨面。本站只留区块标题线与区块底线，条目之间靠留白和墨带区分。
- **[05] 竖向时间轴右侧加「产出」栏**：参考站竖排步骤右侧是空的，本站右栏列该步的可交付物。
- **中文孤字**：标题用 `text-wrap:balance`、正文用 `text-wrap:pretty`，并把 `ch` 单位的
  `max-width` 换成 `em`（`ch` 按「0」字宽算，中文里偏窄）。

## 设计参考

本站的视觉语言、动效时间轴与信息结构全部逆向自参考站，源码留档在 `.reverse/`：

1. **piergorelli.com** —— 主参考。页脚末尾已标注这条参考来源。布局与栅格、GSAP/Lenis 动效时间轴、WebGL2 等高线地形、
   开场蓝图层、自定义光标与磁吸按钮、⌘K 命令面板、⌥G 栅格叠加层、扩散式明暗切换、
   pinned 作品展台与写作列表的悬停动效，全部按其源码逐字移植。
2. **www.for-people.cn** —— 我们自己已上线的站点。明暗扩散切换的圆心与时长、页脚表格版式。

参考站源码里被我们有意改进的两处：**墨水漫过的方向**、**页头导航悬停**。参考站无论指针从上往下还是从下往上，
墨带都从上往下展开（`transform-origin` 在 `:hover` 与 `[data-hot]` 之间硬切，快速划过时
会跳一下）。本站改成墨带锚在指针所在的那条边（`data-fill-edge` + `clip-path`），
从上往下进入则墨从上往下漫过，从下往上进入则墨从下往上漫过，离开时墨带退回指针走的那条边。

## 已知问题

- `typescript` 必须钉在 `^5`：npm 自动补装会拉到 typescript@7（Go 原生版），
  `next build` 报 `The "id" argument must be of type string`。
- `next/font/google` 在 Turbopack 下偶发失败（上游 vercel/next.js#99114），
  同 commit 重跑即成功；`npx next build --webpack` 可绕过。
- `next` 已升级到 `16.5.0`（`npm audit` 0 漏洞）。低于 16.4.4 的版本含
  windows 自托管 RCE 等多个 critical/high 公告，不要降级。