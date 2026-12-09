"use client";

import dynamic from "next/dynamic";

/**
 * 作品区在首屏之下，自带整套蓝图线稿（work.tsx + work-art.tsx）。
 * 只在客户端按需加载：首屏不下载这块 JS，HTML 里也不再预渲染这一段。
 */
export const WorkLazy = dynamic(() => import("./work").then((m) => m.Work), { ssr: false });
