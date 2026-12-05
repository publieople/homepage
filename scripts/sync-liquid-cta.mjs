// 构建前把液态 CTA 组件拉到本地。组件源许可不允许二次分发，因此产物不入库。
// 拉取失败时退回空实现，页面自动显示原有的两个按钮。
import { copyFile, mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

const SRC = "https://leibox.pantoria.cn/ai/packages/liquid-call-cta/react.json";
const ROOT = process.cwd();
const OUT = path.join(ROOT, "src", "vendor", "liquid-cta");
const TPL = path.join(ROOT, "scripts", "templates");

const REAL = ["LiquidCallCta.tsx", "LiquidCallCtaEngine.js", "motion-runtime.ts", "LiquidCallCtaEngine.d.ts"];

async function main() {
  await mkdir(OUT, { recursive: true });
  try {
    const res = await fetch(SRC, { signal: AbortSignal.timeout(45000) });
    if (!res.ok) throw new Error("HTTP " + res.status);
    const pkg = await res.json();
    const files = pkg.files ?? [];
    for (const name of REAL) {
      const file = files.find((f) => f.path === name);
      if (!file) throw new Error("missing " + name);
      await writeFile(path.join(OUT, name), file.content, "utf8");
    }
    await copyFile(path.join(TPL, "liquid-cta-index.real.txt"), path.join(OUT, "index.ts"));
    console.log("[liquid-cta] vendored " + REAL.length + " files");
  } catch (err) {
    await copyFile(path.join(TPL, "liquid-cta-index.stub.txt"), path.join(OUT, "index.ts"));
    console.warn("[liquid-cta] download failed, using fallback: " + err.message);
  }
}

main();