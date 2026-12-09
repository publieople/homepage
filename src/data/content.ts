export type Work = {
  no: string;
  year: string;
  stack: string[];
  title: string;
  client: string;
  desc: string;
  /** 画面原型：每条作品画自己的界面或形态 */
  variant: "museum" | "onefeed" | "dsh";
  /** 真实可核实的项目地址（仓库） */
  links: { label: string; href: string }[];
  /** 成品层逐态说明，与线稿的高亮态一一对应 */
  states: string[];
};

export type Cap = {
  ch: string;
  name: string;
  desc: string;
  ev: string[];
  /** 外链：不填就链到联系区 */
  href?: string;
};

export type Post = {
  date: string;
  title: string;
  desc: string;
  href: string;
};

export const WORK: Work[] = [
  {
    no: "01",
    year: "2026 — 至今",
    stack: ["Vite 8 + React 19", "静态站", "中英双语"],
    title: "前端设计博物馆",
    client: "publieople/design-museum",
    desc: "给界面效果起个名字，再让 AI 照着实现。44 条设计词条、五个展厅，中英双语，每条配能实时调参的活示例和一键复制的提示词。",
    variant: "museum",
    links: [{ label: "查看仓库", href: "https://github.com/publieople/design-museum" }],
    states: ["落地页 · 检索即进入展厅", "展厅 · 五类标本网格", "标本详情 · 参数可调、提示词可复制"],
  },
  {
    no: "02",
    year: "2026 — 至今",
    stack: ["Python 3.12", "七平台聚合", "MIT"],
    title: "OneFeed",
    client: "publieople/onefeed",
    desc: "一屏刷完七个平台——B 站、抖音、小红书、知乎、知乎热榜、掘金、V2EX。本地跑，不登录也能聚合公开内容，配 AI 助手追问单条内容。",
    variant: "onefeed",
    links: [{ label: "查看仓库", href: "https://github.com/publieople/onefeed" }],
    states: ["信息流 · 七平台聚合", "筛选 · 按平台与类型", "追问 · Agent 就单条继续"],
  },
  {
    no: "03",
    year: "2026 — 至今",
    stack: ["DSH 插件", "自动更新", "配置包"],
    title: "DeepSeek Harness 插件生态",
    client: "publieople · 5 个开源插件",
    desc: "为 DeepSeek Harness 写的五个开源插件：自动更新、长会话离屏渲染、模型管理、配置包导入导出、开机自启。",
    variant: "dsh",
    links: [
      { label: "自动更新", href: "https://github.com/publieople/dsh-plugin-autoupdate" },
      { label: "离屏渲染", href: "https://github.com/publieople/dsh-chat-offscreen" },
      { label: "模型管理", href: "https://github.com/publieople/dsh-omniroute-models" },
      { label: "配置包", href: "https://github.com/publieople/dsh-pack-maker" },
      { label: "开机自启", href: "https://github.com/publieople/dsh-autostart" },
    ],
    states: [
      "自动更新 · 只装策略允许的版本，可回滚",
      "离屏渲染 · 长会话不卡",
      "模型管理 · 网关目录与多选",
      "配置包 · 导入导出",
      "开机自启 · systemd 托管",
    ],
  },
];

export const CAPS: Cap[] = [
  {
    ch: "人",
    name: "写作与博客",
    desc: "把复杂的事讲成人能看懂的样子——每两周一篇深度文章，一个持续更新的博客。",
    ev: ["27 篇", "每两周一篇", "长期更新"],
    href: "https://blog.for-people.cn/",
  },
  {
    ch: "民",
    name: "开源与工具",
    desc: "让好用的东西被更多人用上——插件、术语表、文档站，和能直接装的 Skills。",
    ev: ["5 个 DSH 插件", "44 个设计标本", "53 个自有仓库"],
    href: "https://github.com/publieople",
  },
  {
    ch: "公",
    name: "推理与部署",
    desc: "让模型在本地跑起来——私有化推理、可复现的部署、一条命令起一套服务。",
    ev: ["Ollama / vLLM", "ComfyUI 工作流", "私有化部署"],
  },
  {
    ch: "仆",
    name: "全栈交付",
    desc: "让一个想法自己上线——从设计到部署到运维，一个人的完整闭环。",
    ev: ["设计博物馆", "OneFeed", "个人主页"],
  },
];

export const POSTS: Post[] = [
  {
    date: "2026-12-06",
    title: "Argus — 换掉 Windows 自带的任务管理器",
    desc: "Rust 写的 Windows 任务管理器，能替换系统自带的那个，Ctrl+Shift+Esc 直接打开它，还带历史回溯和端口查找。",
    href: "https://blog.for-people.cn/article/argus",
  },
  {
    date: "2026-12-05",
    title: "Pulse — 给 Windows 配一个现代文件管理器",
    desc: "Windows 开源文件管理器，多窗格工作区、拼音整盘搜索、空格预览，还有一个先给方案再动手的助手。",
    href: "https://blog.for-people.cn/article/pulse",
  },
  {
    date: "2026-12-03",
    title: "LeiBox — 给页面挑一箱好玩的组件",
    desc: "网页交互与动效的组件收藏站，83 个组件带六套框架源码，还能装 Skill 让 AI 自己搜。",
    href: "https://blog.for-people.cn/article/leibox",
  },
];

export const MACHINE_LINE =
  "把复杂技术拆成能跑的方案——AI 应用、团队基建、开源工具。";
