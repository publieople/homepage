const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const get = async (u) => {
  const r = await fetch(u, { headers: { "user-agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/158 Safari/537.36", "cache-control": "no-cache" } });
  return { status: r.status, text: await r.text() };
};
let home = null;
for (let i = 0; i < 6; i++) {
  home = await get("https://www.for-people.cn/?t=" + Date.now());
  if (home.text.includes("用一句话筛")) break;
  await sleep(8000);
}
const html = home.text;
const has = (s) => html.includes(s);
const checks = [
  ["OneFeed 成品层是新版（筛选框文案）", has("用一句话筛，比如")],
  ["OneFeed 顶栏新版（feed · N sources）", has("feed · 7 sources")],
  ["OneFeed 底部追问条（问 OneFeed）", has("问 OneFeed")],
  ["OneFeed 平台胶囊可交互（of-chip）", has("of-chip")],
  ["平台计数（全部 589）", has("589")],
  ["DSH 安装命令条", has("dsh plugin --profile web add")],
  ["能力域：写作与博客", has("写作与博客")],
  ["能力域链博客 blog.for-people.cn", has("https://blog.for-people.cn/")],
  ["能力域：开源与工具链 GitHub 主页", has("https://github.com/publieople")],
  ["全页无「通识企划」", !has("通识企划")],
  ["全页无「通识写作」", !has("通识写作")],
  ["meta 已含「深度写作」", has("深度写作")],
  ["无「下一态」按钮", !has("下一态")],
  ["无「看蓝图」按钮", !has("看蓝图")],
  ["保留「查看仓库」", has("查看仓库")],
  ["保留「聊这个项目」", has("聊这个项目")],
  ["三条作品仍在", has("前端设计博物馆") && has("OneFeed") && has("DeepSeek Harness 插件生态")],
  ["坐标仍脱敏", has("31.2° N, 121.5° E") && !html.includes("31.23")],
  ["279 条俗称口径未变", has("279 条俗称")],
];
const resume = await get("https://www.for-people.cn/resume/?t=" + Date.now());
const rtext = resume.text.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
const ban = rtext.match(/中侨|研究所|终端服务部|大学|本科|31 人|4×A10|A10|看板|签到|初审|飞书|集群|方向组|部门/);
checks.push(["/resume/ 可打开", resume.status === 200]);
checks.push(["/resume/ 仍是脱敏版（无机构/编制/内部信息）", !ban]);
checks.push(["/resume/ 保留职位与项目成果", /技术负责人/.test(rtext) && /前端设计博物馆/.test(rtext) && /OneFeed/.test(rtext)]);
for (const [n, ok] of checks) console.log((ok ? "PASS  " : "FAIL  ") + n + (ok ? "" : "  -> " + (ban ? ban[0] : "")));
const fails = checks.filter((c) => !c[1]).length;
console.log("\n=== " + (checks.length - fails) + "/" + checks.length + " PASS, " + fails + " FAIL ===");
process.exit(fails ? 1 : 0);
