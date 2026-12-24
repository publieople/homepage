#!/usr/bin/env node
/**
 * 从博客 RSS 拉最新三篇、从 sitemap 数文章总数，写进 src/data/blog-posts.json（已提交，页面按快照渲染）。
 * dev / build 前自动跑；外网不可用或解析失败时保留旧快照并正常退出，构建不会因此失败。
 */
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

const FEED = "https://blog.for-people.cn/api/rss";
const SITEMAP = "https://blog.for-people.cn/sitemap.xml";
const OUT = path.join(process.cwd(), "src/data/blog-posts.json");
const UA = "Mozilla/5.0 (compatible; publieople-homepage/1.0)";
const LIMIT = 3;

const unescape = (value) =>
  value
    .replace(/&amp;/g, "&")
    .replace(/&#(\d+);/g, (_, code) => String.fromCodePoint(Number(code)))
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'");

const strip = (html) => unescape(html.replace(/<[^>]*>/g, " ")).replace(/\s+/g, " ").trim();

/** 取 <tag>…</tag> 的内容，CDATA 包裹的剥掉外壳 */
function pick(chunk, tag) {
  const open = "<" + tag + ">";
  const close = "</" + tag + ">";
  const i = chunk.indexOf(open);
  if (i < 0) return "";
  const j = chunk.indexOf(close, i + open.length);
  if (j < 0) return "";
  const raw = chunk.slice(i + open.length, j);
  return raw.startsWith("<![CDATA[") && raw.endsWith("]]>") ? raw.slice(9, -3) : raw;
}

function parseItems(xml) {
  return xml
    .split("<item>")
    .slice(1)
    .map((chunk) => {
      const href = pick(chunk, "link").trim();
      // NotionNext 用 "~" 连接主副标题，站上显示破折号
      const title = strip(pick(chunk, "title")).replace(/\s*~\s*/, " — ");
      const desc = strip(pick(chunk, "description")).slice(0, 120);
      const when = new Date(pick(chunk, "pubDate"));
      if (!href || !title || Number.isNaN(when.getTime())) return null;
      return { date: when.toISOString().slice(0, 10), title, desc, href };
    })
    .filter(Boolean);
}

/** 数不出来就沿用上一次的总数 */
async function countPosts() {
  try {
    const res = await fetch(SITEMAP, { headers: { "user-agent": UA }, signal: AbortSignal.timeout(15000) });
    const urls = (await res.text()).match(/<loc>[^<]*\/article\/[^<]*<\/loc>/g);
    if (urls) return new Set(urls).size;
  } catch {}
  return JSON.parse(await readFile(OUT, "utf8")).total;
}

async function main() {
  const res = await fetch(FEED, {
    headers: { "user-agent": UA },
    signal: AbortSignal.timeout(15000),
  });
  if (!res.ok) throw new Error(res.status + " " + FEED);
  const posts = parseItems(await res.text()).slice(0, LIMIT);
  if (posts.length === 0) throw new Error("feed returned no items");
  await mkdir(path.dirname(OUT), { recursive: true });
  await writeFile(
    OUT,
    JSON.stringify({ generatedAt: new Date().toISOString(), total: await countPosts(), posts }, null, 2) + "\n",
  );
  console.log("blog: 同步 " + posts.length + " 篇 → " + path.relative(process.cwd(), OUT));
}

main().catch((error) => {
  console.warn("blog: 同步跳过，保留现有快照 — " + error.message);
  process.exit(0);
});
