"use client";

type ColLink = { l: string; h: string; ext?: boolean; sameTab?: boolean };

const COLS: { t: string; links: ColLink[] }[] = [
  {
    t: "站内",
    links: [
      { l: "作品", h: "#work" },
      { l: "能力", h: "#cap" },
      { l: "关于", h: "#about" },
      { l: "写作", h: "#blog" },
      { l: "简历", h: "/resume/" },
    ],
  },
  {
    t: "别处",
    links: [
      { l: "GitHub", h: "https://github.com/publieople", ext: true },
      { l: "博客", h: "https://blog.for-people.cn/", ext: true, sameTab: true },
      { l: "知乎", h: "https://www.zhihu.com/people/2631792752", ext: true },
    ],
  },
  {
    t: "联系",
    links: [
      { l: "z2631792752@gmail.com", h: "mailto:z2631792752@gmail.com" },
      { l: "DSH 插件", h: "https://dsh.works/awesome-dsh-plugins/", ext: true },
      { l: "Bilibili", h: "https://space.bilibili.com/324858924", ext: true },
    ],
  },
];

const TB = [
  { k: "站点", v: "www.for-people.cn" },
  { k: "技术", v: "Next.js 16 / React 19" },
  { k: "字体", v: "Geist / Geist Mono" },
  { k: "坐标", v: "31.2° N, 121.5° E" },
  { k: "版权", v: "© 2026 人民公仆" },
  { k: "授权", v: "MIT" },
];

export function SiteFooter() {
  return (
    <footer className="site-footer wrap" id="contact" data-rail="联系">
      <div className="grid-12 footer-top">
        <p className="footer-claim h3">
          有想推进的事？<a href="mailto:z2631792752@gmail.com" className="link accent">找我聊聊。</a>
        </p>
        {COLS.map((col) => (
          <div className="footer-col" key={col.t}>
            <p className="note">{col.t}</p>
            <ul>
              {col.links.map((link) => (
                <li key={link.l}>
                  <a
                    className="link"
                    href={link.h}
                    target={link.ext && !link.sameTab ? "_blank" : undefined}
                    rel="noopener"
                  >
                    {link.l}{link.ext ? <span className="arrow"> {link.sameTab ? "→" : "↗"}</span> : null}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      <div className="footer-sign">
        <p className="footer-mark" aria-hidden="true">为人民服务</p>
        <div className="tb note">
          <dl className="tb__cells">
            {TB.map((cell) => (
              <div key={cell.k}>
                <dt>{cell.k}</dt>
                <dd className="tb__val">{cell.v}</dd>
              </div>
            ))}
          </dl>
          <div className="tb__cap">
            <span>本页无 Cookie 追踪 · 站点源码在 GitHub 公开</span>
            <a className="tb__link" href="https://github.com/publieople/homepage">github.com/publieople/homepage</a>
          </div>
        </div>
        <div className="footer-bottom note">
          <span>© 2026 人民公仆 / Publieople</span>
          <span>31.2° N, 121.5° E · 上海</span>
        </div>
        <p className="footer-ref note">
          视觉与动效参考 ·{" "}
          <a href="https://piergorelli.com" target="_blank" rel="noopener">
            piergorelli.com
          </a>
        </p>
      </div>
    </footer>
  );
}
