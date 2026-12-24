#!/usr/bin/env node
/**
 * 从 GitHub 拉公开仓库，写进 src/data/projects.json（已提交，页面按快照渲染）。
 * dev / build 前自动跑；取不到时保留旧快照并正常退出，构建不会因此失败。
 *
 * 会进「更多项目」的仓库：不是 fork、没归档、写了简介、没有 hide-home 标签、不在 HIDE 里。
 */
import { execFile } from "node:child_process";
import { writeFile } from "node:fs/promises";
import path from "node:path";
import { promisify } from "node:util";

const LOGIN = "publieople";
const HIDE_TOPIC = "hide-home";
const HIDE = [LOGIN, "homepage", "blog-comments"];
const OUT = path.join(process.cwd(), "src/data/projects.json");
const run = promisify(execFile);

const QUERY = `query($login: String!, $after: String) { user(login: $login) {
  own: repositories(ownerAffiliations: OWNER, privacy: PUBLIC, isFork: false) { totalCount }
  repositories(first: 50, after: $after, ownerAffiliations: OWNER, isFork: false, privacy: PUBLIC,
    orderBy: { field: PUSHED_AT, direction: DESC }) {
    pageInfo { hasNextPage endCursor }
    nodes {
      name description url homepageUrl isArchived pushedAt
      primaryLanguage { name }
      readme: object(expression: "HEAD:README.md") { ... on Blob { text } }
      repositoryTopics(first: 20) { nodes { topic { name } } }
    }
  } } }`;

/** CI 里用 GITHUB_TOKEN；本机没设就借用已登录的 gh */
async function graphql(variables) {
  const token = process.env.GITHUB_TOKEN || process.env.GH_TOKEN;
  let body;
  if (token) {
    const res = await fetch("https://api.github.com/graphql", {
      method: "POST",
      headers: { authorization: `Bearer ${token}`, "user-agent": `${LOGIN}-homepage` },
      body: JSON.stringify({ query: QUERY, variables }),
      signal: AbortSignal.timeout(30000),
    });
    if (!res.ok) throw new Error(`GitHub ${res.status}`);
    body = await res.json();
  } else {
    const args = ["api", "graphql", "-f", `query=${QUERY}`];
    for (const [key, value] of Object.entries(variables)) if (value) args.push("-f", `${key}=${value}`);
    const { stdout } = await run("gh", args, { maxBuffer: 1 << 26, timeout: 60000 });
    body = JSON.parse(stdout);
  }
  if (body.errors?.length) throw new Error(body.errors[0].message);
  return body.data.user;
}

/** 日期按上海时间算 */
const dayOf = (iso) => new Date(Date.parse(iso) + 8 * 3600e3).toISOString().slice(0, 10);

const isSite = (url) => /^https?:\/\//.test(url ?? "") && !/^https?:\/\/(www\.)?github\.com\//.test(url);

/** README 的一级标题就是项目的正式名字；太长或没有的，退回仓库名 */
function titleOf(repo) {
  const text = (repo.readme?.text ?? "").replace(/```[\s\S]*?```/g, "");
  const heading = text.match(/^#\s+(.+)$/m)?.[1] ?? text.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i)?.[1] ?? "";
  const clean = heading
    .replace(/<[^>]*>/g, "")
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/[*`]/g, "")
    .split(/\s+[—–|·:-]\s+|[：（(]/)[0]
    .replace(/[\p{Extended_Pictographic}\uFE0F\u200D]/gu, "")
    .trim();
  return clean && clean.length <= 24 ? clean : repo.name;
}

async function main() {
  const repos = [];
  let total = 0;
  let after = null;
  do {
    const user = await graphql({ login: LOGIN, after });
    total = user.own.totalCount;
    repos.push(...user.repositories.nodes);
    after = user.repositories.pageInfo.hasNextPage ? user.repositories.pageInfo.endCursor : null;
  } while (after);
  if (!repos.length) throw new Error("没有取到仓库");

  const projects = repos
    .filter(
      (r) =>
        !r.isArchived &&
        r.description?.trim() &&
        !HIDE.includes(r.name) &&
        !r.repositoryTopics.nodes.some((n) => n.topic.name === HIDE_TOPIC),
    )
    .map((r) => ({
      name: r.name,
      title: titleOf(r),
      desc: r.description.trim(),
      url: r.url,
      site: isSite(r.homepageUrl) ? r.homepageUrl : null,
      language: r.primaryLanguage?.name ?? null,
      pushed: dayOf(r.pushedAt),
    }));

  await writeFile(OUT, JSON.stringify({ generatedAt: new Date().toISOString(), total, projects }, null, 2) + "\n");
  console.log(`github: 同步 ${projects.length} 个项目（自有公开仓库共 ${total} 个，不含 fork）→ ${path.relative(process.cwd(), OUT)}`);
}

main().catch((error) => {
  console.warn(`github: 同步跳过，保留现有快照 — ${error.message.split("\n")[0]}`);
  process.exit(0);
});
