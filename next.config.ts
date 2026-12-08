import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // 无头 Chrome / CDP 测试用的来源，避免 dev HMR websocket 被拦
  allowedDevOrigins: ["127.0.0.1", "localhost"],
  // dev 指示器会压在 hero 文案上，截图与预览都受影响
  devIndicators: false,
  // 纯静态导出：构建产物在 out/，直接丢给 GitHub Pages
  output: "export",
  // 目录式 URL：/resume/ 而不是 /resume
  trailingSlash: true,
};

export default nextConfig;
