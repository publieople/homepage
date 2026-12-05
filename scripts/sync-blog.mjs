#!/usr/bin/env node
/**
 * Pull the three newest posts from the blog's RSS endpoint and cache their
 * covers locally. Runs before `dev` and `build`; the generated data file is
 * committed so a failed fetch never breaks a build.
 */
import { mkdir, writeFile, readFile } from "node:fs/promises";
import path from "node:path";

const FEED = "https://blog.for-people.cn/api/rss";
const SITE = "https://blog.for-people.cn";
const OUT_DATA = path.join(process.cwd(), "src/data/blog-posts.json");
const OUT_COVERS = path.join(process.cwd(), "public/blog-covers");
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

async function get(url) {
  const res = await fetch(url, { headers: { "user-agent": UA }, signal: AbortSignal.timeout(25000) });
  if (!res.ok) throw new Error(`${res.status} ${url}`);
  return res;
}

function parseItems(xml) {
  return xml
    .split("<item>")
    .slice(1)
    .map((chunk) => {
      const pick = (tag) => {
        const cdata = chunk.match(new RegExp(`<${tag}><!\\[CDATA\\[([\\s\\S]*?)\\]\\]></${tag}>`));
        if (cdata) return cdata[1];
        const plain = chunk.match(new RegExp(`<${tag}>([\\s\\S]*?)</${tag}>`));
        return plain ? plain[1] : "";
      };
      const link = pick("link").trim();
      // NotionNext joins title and subtitle with "~"; show an em dash instead.
      const title = strip(pick("title")).replace(/\s*~\s*/, " — ");
      const desc = strip(pick("description")).slice(0, 120);
      const date = new Date(pick("pubDate")).toISOString().slice(0, 10);
      return link && title ? { title, href: link, date, desc } : null;
    })
    .filter(Boolean);
}

async function cover(post) {
  try {
    const html = await (await get(post.href)).text();
    const raw = html.match(/<meta property="og:image" content="([^"]+)"/)?.[1];
    if (!raw) return null;
    const url = unescape(raw);
    const slug = post.href.split("/").pop();
    const file = `${slug}.jpg`;
    const img = await get(`${url}&width=900`);
    const type = img.headers.get("content-type") ?? "";
    if (!type.startsWith("image/")) return null;
    const bytes = Buffer.from(await img.arrayBuffer());
    if (bytes.length < 2000) return null;
    await mkdir(OUT_COVERS, { recursive: true });
    await writeFile(path.join(OUT_COVERS, file), bytes);
    console.log(`  cover ${file} ${(bytes.length / 1024).toFixed(0)}KB`);
    return `/blog-covers/${file}`;
  } catch (error) {
    console.warn(`  cover failed for ${post.href}: ${error.message}`);
    return null;
  }
}

async function main() {
  const posts = parseItems(await (await get(FEED)).text()).slice(0, LIMIT);
  if (posts.length === 0) throw new Error("feed returned no items");
  for (const post of posts) post.cover = await cover(post);
  const previous = await readFile(OUT_DATA, "utf8").then(JSON.parse).catch(() => null);
  // Keep an old cover when this run could not fetch one (Notion hiccups).
  for (const post of posts) {
    if (post.cover) continue;
    post.cover = previous?.posts?.find((old) => old.href === post.href)?.cover ?? null;
  }
  const payload = { generatedAt: new Date().toISOString(), posts };
  await mkdir(path.dirname(OUT_DATA), { recursive: true });
  await writeFile(OUT_DATA, `${JSON.stringify(payload, null, 2)}\n`);
  console.log(`blog: wrote ${posts.length} posts to ${path.relative(process.cwd(), OUT_DATA)}`);
}

main().catch((error) => {
  console.warn(`blog: sync skipped — ${error.message}`);
  process.exit(0);
});
