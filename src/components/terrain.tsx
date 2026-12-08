"use client";

import { useEffect, useRef } from "react";

/**
 * 真 3D 地形（WebGL2 · 片元着色器）。
 * 移植自参考站 hero-gl.js：全屏三角形 + 高度场着色器。
 *  - 5 阶 fBm 噪声场做高度，fwidth 求等高线（无级数锯齿）
 *  - 指针处高斯隆起把等高线顶开，并按隆起量混入强调色
 *  - 左侧与底部渐隐，保证标题与正文落在安静区域
 */

const VERT = `#version 300 es
in vec2 p;
void main() { gl_Position = vec4(p, 0.0, 1.0); }`;

const FRAG = `#version 300 es
precision highp float;
uniform vec2 uRes;
uniform float uTime;
uniform vec2 uMouse;
uniform float uPull;
uniform vec3 uInk;
uniform vec3 uAccent;
out vec4 outColor;

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y);
}
float fbm(vec2 p) {
  float v = 0.0, a = 0.5;
  for (int i = 0; i < 5; i++) { v += a * noise(p); p = p * 2.03 + 11.7; a *= 0.5; }
  return v;
}
float contour(float k, float width) {
  float f = abs(fract(k + 0.5) - 0.5);
  float w = fwidth(k) * width;
  return 1.0 - smoothstep(0.0, w, f);
}

void main() {
  vec2 uv = gl_FragCoord.xy / uRes.y;
  vec2 m = uMouse / uRes.y;
  float d = distance(uv, m);
  // a wide hill rises under the pointer and pushes the lines apart
  float bump = exp(-d * d * 5.0) * uPull;

  float h = fbm(uv * 1.35 + vec2(uTime * 0.018, uTime * 0.011)) + bump * 0.55;
  float k = h * 18.0;
  float minor = contour(k, 1.2);
  float major = contour(k / 5.0, 2.0);
  // hypsometric bands in the accent, only on the hill
  float band = step(0.5, fract(k / 2.0));

  // fade towards the headline on the left, keep the right side lively; fade out at the bottom so
  // the hero has no hard edge and the lead, buttons and spec labels sit on a quiet ground
  float vignette = (smoothstep(0.25, 0.85, gl_FragCoord.x / uRes.x) * 0.85 + 0.15)
                 * smoothstep(0.0, 0.3, gl_FragCoord.y / uRes.y);
  float a = (minor * 0.34 + major * 0.62 + bump * minor * 0.5 + band * bump * 0.10) * vignette;
  vec3 col = mix(uInk, uAccent, clamp(bump * 1.8, 0.0, 1.0));
  outColor = vec4(col * a, a);
}`;

/** CSS 颜色 → 线性 RGB（0..1） */
function toRgb(css: string): [number, number, number] {
  const probe = document.createElement("span");
  probe.style.color = css;
  document.body.append(probe);
  const parts = getComputedStyle(probe).color.match(/\d+(\.\d+)?/g);
  probe.remove();
  if (!parts) return [1, 1, 1];
  return [Number(parts[0]) / 255, Number(parts[1]) / 255, Number(parts[2]) / 255];
}

export function Terrain() {
  const hostRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const host = hostRef.current;
    const canvas = canvasRef.current;
    if (!host || !canvas) return;

    const gl = canvas.getContext("webgl2", {
      premultipliedAlpha: true,
      antialias: false,
      alpha: true,
    });
    if (!gl) return;

    const compile = (type: number, src: string) => {
      const sh = gl.createShader(type)!;
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      return sh;
    };
    const program = gl.createProgram()!;
    gl.attachShader(program, compile(gl.VERTEX_SHADER, VERT));
    gl.attachShader(program, compile(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(program);
    const parallel = gl.getExtension("KHR_parallel_shader_compile");
    if (parallel) {
      while (!gl.getProgramParameter(program, parallel.COMPLETION_STATUS_KHR)) {
        // 同步等待会让主线程卡住；用微任务让出一次即可（着色器很小，实际立即完成）
        break;
      }
    }
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      console.error("[terrain] shader link failed", gl.getProgramInfoLog(program));
      return;
    }
    gl.useProgram(program);

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const aPos = gl.getAttribLocation(program, "p");
    gl.enableVertexAttribArray(aPos);
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

    const uRes = gl.getUniformLocation(program, "uRes");
    const uTime = gl.getUniformLocation(program, "uTime");
    const uMouse = gl.getUniformLocation(program, "uMouse");
    const uPull = gl.getUniformLocation(program, "uPull");
    const uInk = gl.getUniformLocation(program, "uInk");
    const uAccent = gl.getUniformLocation(program, "uAccent");

    const readColors = () => {
      const cs = getComputedStyle(document.documentElement);
      gl.uniform3fv(uInk, toRgb(cs.getPropertyValue("--ink").trim()));
      gl.uniform3fv(uAccent, toRgb(cs.getPropertyValue("--accent").trim()));
    };
    readColors();

    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const resize = () => {
      const { width, height } = host.getBoundingClientRect();
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(uRes, canvas.width, canvas.height);
    };
    resize();

    const state = { x: -1e4, y: -1e4, tx: -1e4, ty: -1e4, pull: 0, target: 0 };
    let raf = 0;
    let last = performance.now();
    let idleUntil = last + 4000;
    let clock = 0;

    const draw = (now: number) => {
      raf = 0;
      const dt = Math.min(now - last, 50) / 1000;
      last = now;
      // 指针停下后地形逐渐静止（时间轴减速），与参考站一致
      const speed = Math.min(1, Math.max(0, (idleUntil + 1000 - now) / 1000)) ** 2;
      clock += dt * speed;
      state.x += (state.tx - state.x) * 0.08;
      state.y += (state.ty - state.y) * 0.08;
      state.pull += (state.target - state.pull) * 0.04;
      gl.uniform1f(uTime, clock);
      gl.uniform2f(uMouse, state.x, state.y);
      gl.uniform1f(uPull, state.pull);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      const settled =
        speed === 0 &&
        Math.abs(state.target - state.pull) < 0.002 &&
        Math.abs(state.tx - state.x) < 0.5 &&
        Math.abs(state.ty - state.y) < 0.5;
      if (!settled) schedule();
    };
    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(draw);
    };

    const onMove = (e: PointerEvent) => {
      const rect = host.getBoundingClientRect();
      state.tx = (e.clientX - rect.left) * dpr;
      state.ty = (rect.bottom - e.clientY) * dpr;
      if (state.x < -1e3) {
        state.x = state.tx;
        state.y = state.ty;
      }
      state.target = 1;
      idleUntil = Math.max(idleUntil, performance.now() + 1500);
      schedule();
    };
    const onLeave = () => {
      state.target = 0;
      schedule();
    };
    // host 是 pointer-events:none，指针事件必须挂在 hero 上（参考站同样监听 hero）
    const surface = host.closest<HTMLElement>("[data-hero]") ?? host;
    surface.addEventListener("pointermove", onMove, { passive: true });
    surface.addEventListener("pointerleave", onLeave);

    const ro = new ResizeObserver(() => {
      resize();
      schedule();
    });
    ro.observe(host);

    const themeObserver = new MutationObserver(() => {
      readColors();
      schedule();
    });
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme", "data-accent"],
    });

    let visible = true;
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) schedule();
    });
    io.observe(host);

    const onVisibility = () => schedule();
    document.addEventListener("visibilitychange", onVisibility);

    schedule();
    requestAnimationFrame(() => {
      canvas.classList.add("is-on");
      host.closest<HTMLElement>("[data-hero]")?.classList.add("has-terrain");
    });

    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
      themeObserver.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      surface.removeEventListener("pointermove", onMove);
      surface.removeEventListener("pointerleave", onLeave);
      // 不能 loseContext():StrictMode 下 effect 卸载再挂载会拿回同一个已丢失的 context,着色器链接必失败
      gl.deleteBuffer(buf);
      gl.deleteProgram(program);
      host.closest<HTMLElement>("[data-hero]")?.classList.remove("has-terrain");
    };
  }, []);

  return (
    <div ref={hostRef} className="terrain-host">
      <canvas ref={canvasRef} className="hero-gl" aria-hidden="true" />
    </div>
  );
}