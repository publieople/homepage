"use client";

import { useEffect, useRef, useState } from "react";
import { motion, useInView } from "framer-motion";
import { ArrowUpRight, ChevronRight } from "lucide-react";
import feed from "@/data/blog-posts.json";

type Post = {
  title: string;
  href: string;
  desc: string;
  date: string;
  cover: string | null;
};

/** Build-time snapshot written by scripts/sync-blog.mjs. */
const SNAPSHOT: Post[] = feed.posts;
const FEED_URL = "https://blog.for-people.cn/api/rss";

const strip = (html: string) =>
  html
    .replace(/<[^>]*>/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&#(\d+);/g, (_, code: string) => String.fromCodePoint(Number(code)))
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/\s+/g, " ")
    .trim();

/**
 * The site is static, so the cards ship with the build-time snapshot. The feed
 * answers with `Access-Control-Allow-Origin: *`, so a newer post still shows up
 * on the next visit without waiting for a rebuild.
 */
function parseFeed(xml: string): Post[] {
  return xml
    .split("<item>")
    .slice(1)
    .map((chunk) => {
      const pick = (tag: string) => {
        const cdata = chunk.match(
          new RegExp(`<${tag}><!\\[CDATA\\[([\\s\\S]*?)\\]\\]></${tag}>`)
        );
        if (cdata) return cdata[1];
        const plain = chunk.match(new RegExp(`<${tag}>([\\s\\S]*?)</${tag}>`));
        return plain ? plain[1] : "";
      };
      const href = pick("link").trim();
      const title = strip(pick("title")).replace(/\s*~\s*/, " — ");
      if (!href || !title) return null;
      // Covers are downloaded at build time; a brand-new post falls back to the
      // gradient placeholder until the next build picks its cover up.
      const known = SNAPSHOT.find((post) => post.href === href && post.cover);
      return {
        title,
        href,
        desc: strip(pick("description")).slice(0, 120),
        date: new Date(pick("pubDate")).toISOString().slice(0, 10),
        cover: known?.cover ?? null,
      } satisfies Post;
    })
    .filter((post): post is Post => post !== null);
}

function Cover({ post }: { post: Post }) {
  if (!post.cover) {
    return (
      <div className="size-full bg-[radial-gradient(120%_120%_at_20%_0%,color-mix(in_oklab,var(--primary)_28%,transparent),transparent_60%),radial-gradient(120%_120%_at_100%_100%,color-mix(in_oklab,var(--foreground)_12%,transparent),transparent_55%)]" />
    );
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element -- static export, images are unoptimized
    <img
      src={post.cover}
      alt=""
      loading="lazy"
      decoding="async"
      className="size-full object-cover transition-transform duration-700 group-hover:scale-[1.04]"
    />
  );
}

function BlogCard({ post, index }: { post: Post; index: number }) {
  return (
    <motion.a
      href={post.href}
      target="_blank"
      rel="noreferrer"
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-60px" }}
      transition={{ duration: 0.4, delay: index * 0.08 }}
      className="group flex w-[280px] flex-shrink-0 snap-start sm:w-[320px]"
    >
      <div className="relative flex h-full w-full flex-col overflow-hidden rounded-xl border border-border bg-card transition-all duration-300 hover:border-primary/30 hover:shadow-[0_0_0_1px] hover:shadow-primary/10">
        <div className="relative h-[150px] overflow-hidden border-b border-border/40 bg-muted/30">
          <Cover post={post} />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-card/90 via-card/10 to-transparent" />
          {index === 0 && (
            <span className="absolute left-4 top-4 rounded-full bg-background/70 px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.16em] text-primary backdrop-blur">
              最新
            </span>
          )}
          <ArrowUpRight className="absolute right-4 top-4 size-4 text-background/70 transition-all duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-primary" />
        </div>

        <div className="flex flex-1 flex-col p-5">
          <h3 className="text-sm font-[400] text-foreground transition-colors group-hover:text-primary">
            {post.title}
          </h3>
          <p className="mt-2 text-xs font-[300] leading-relaxed text-muted-foreground">
            {post.desc}
          </p>
          <div className="mt-auto flex items-center justify-between border-t border-border/30 pt-3">
            <span className="font-mono text-[10px] font-[300] text-muted-foreground/60">
              {post.date.replace(/-/g, ".")}
            </span>
            <span className="text-[10px] font-[300] text-muted-foreground/40 transition-colors group-hover:text-primary/70">
              阅读全文 ↗
            </span>
          </div>
        </div>
      </div>
    </motion.a>
  );
}

function AllPostsCard() {
  return (
    <motion.a
      href="https://blog.for-people.cn/"
      target="_blank"
      rel="noreferrer"
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-60px" }}
      transition={{ duration: 0.4, delay: 0.3 }}
      className="group w-[200px] flex-shrink-0 snap-start"
    >
      <div className="relative flex h-full flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-border/50 bg-card/50 p-8 transition-all duration-300 hover:border-primary/30 hover:bg-card hover:shadow-[0_0_0_1px] hover:shadow-primary/10">
        <div className="inline-flex size-12 items-center justify-center rounded-full bg-primary/10 text-primary transition-transform duration-300 group-hover:scale-110">
          <ChevronRight className="size-5" />
        </div>
        <span className="text-xs font-[400] text-muted-foreground/60 transition-colors group-hover:text-foreground">
          查看全部文章
        </span>
      </div>
    </motion.a>
  );
}

export function Blog() {
  const sectionRef = useRef<HTMLDivElement>(null);
  const [posts, setPosts] = useState<Post[]>(SNAPSHOT);

  useEffect(() => {
    let alive = true;
    fetch(FEED_URL)
      .then((res) => (res.ok ? res.text() : Promise.reject(new Error(String(res.status)))))
      .then((xml) => {
        if (!alive) return;
        const next = parseFeed(xml).slice(0, 3);
        if (next.length > 0) setPosts(next);
      })
      .catch(() => {
        // Offline or the feed is down: the build-time snapshot stays on screen.
      });
    return () => {
      alive = false;
    };
  }, []);

  return (
    <section
      id="blog"
      data-od-id="blog"
      className="snap-screen relative flex flex-col justify-center py-24 md:py-0"
    >
      <div className="mx-auto w-full max-w-6xl px-6">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-80px" }}
          transition={{ duration: 0.6 }}
        >
          <p className="mb-4 font-mono text-xs uppercase tracking-[0.18em] text-primary/80">
            /blog
          </p>
          <h2 className="mb-2 text-3xl font-[300] tracking-[-0.02em] text-foreground sm:text-4xl">
            精选文章
          </h2>
          <p className="mb-8 text-sm font-[300] text-muted-foreground/60">
            更多文章请访问{" "}
            <a
              href="https://blog.for-people.cn/"
              target="_blank"
              rel="noreferrer"
              className="text-primary hover:underline"
            >
              blog.for-people.cn
            </a>
          </p>
        </motion.div>
      </div>

      <div className="relative">
        <div
          ref={sectionRef}
          className="flex snap-x snap-mandatory gap-4 overflow-x-auto pb-4 pl-[max(1.5rem,calc((100vw-72rem)/2+1.5rem))] pr-6 scrollbar-hide scroll-pl-[max(1.5rem,calc((100vw-72rem)/2+1.5rem))] md:pr-16"
          style={{
            scrollbarWidth: "none",
            msOverflowStyle: "none",
            WebkitOverflowScrolling: "touch",
          }}
        >
          {posts.map((post, index) => (
            <BlogCard key={post.href} post={post} index={index} />
          ))}
          <AllPostsCard />
        </div>
      </div>

      <style jsx>{`
        div::-webkit-scrollbar {
          display: none;
        }
      `}</style>
    </section>
  );
}
