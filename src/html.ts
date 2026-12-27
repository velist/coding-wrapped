import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import type { WrappedReport } from "./types.js";
import { assertReportPrivacy } from "./privacy.js";
import { composeDossier } from "./receipt.js";

export interface HtmlOptions {
  hosted?: boolean;
  lanAddresses?: string[];
  phoneView?: boolean;
}

function findFile(rel: string): string {
  const here = path.dirname(fileURLToPath(import.meta.url));
  const candidates = [
    path.join(here, rel),
    path.join(here, "..", rel),
    path.join(here, "..", "..", rel),
    path.join(process.cwd(), rel),
    path.join(process.cwd(), "dist", rel),
  ];
  for (const file of candidates) {
    if (fs.existsSync(file)) return file;
  }
  throw new Error(`Missing asset ${rel}`);
}

export function renderHtml(report: WrappedReport, options: HtmlOptions = {}): string {
  const leaks = assertReportPrivacy(report);
  if (leaks.length) {
    throw new Error("Refusing to render a report that still contains private paths or secrets.");
  }
  const css = fs.readFileSync(findFile("web/styles.css"), "utf8");
  const app = fs.readFileSync(findFile("web/app.js"), "utf8");
  const qr = fs.readFileSync(findFile("vendor/qrcode.js"), "utf8");
  const payload = JSON.stringify(report).replace(/</g, "\\u003c");
  const dossier = JSON.stringify({ zh: composeDossier(report, "zh"), en: composeDossier(report, "en") }).replace(/</g, "\\u003c");
  const hosted = options.hosted ? "true" : "false";
  const lan = JSON.stringify(options.lanAddresses ?? []).replace(/</g, "\\u003c");
  const preview = options.hosted
    ? `<meta property="og:title" content="coding-wrapped">
<meta property="og:image" content="/og.jpg">
<meta property="og:image:type" content="image/jpeg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
`
    : "";
  return `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${report.year} AI Spend Wrapped</title>
<meta name="description" content="${report.year} Coding Wrapped. Estimate annual AI spend from identified model API list prices, locally and without uploads.">
${preview}<style>${css}</style>
</head>
<body${options.phoneView ? ' data-phone-view' : ''}>
<div class="desk">
  <div class="stage" id="stage">
    <div class="viewport" id="viewport">
      <div class="track" id="track">${options.phoneView ? `<div class="page loading">
        <strong>正在启封年度档案… / Opening your annual dossier…</strong>
        <p>如果微信里一直打不开，请用手机相机重新扫码，在系统浏览器打开。</p>
        <p>If WeChat stalls, scan again with your camera and open in a browser.</p>
      </div>` : ""}</div>
    </div>
    <div class="nav">
      <button type="button" id="prev" aria-label="Previous">‹</button>
      <div class="dots" id="dots"></div>
      <button type="button" id="next" aria-label="Next">›</button>
    </div>
  </div>
  <svg class="grain" xmlns="http://www.w3.org/2000/svg"><filter id="dg"><feTurbulence type="fractalNoise" baseFrequency="0.8" numOctaves="2" seed="3"/><feColorMatrix values="0 0 0 0 0.4  0 0 0 0 0.34  0 0 0 0 0.24  0 0 0 0.4 0"/></filter><rect width="100%" height="100%" filter="url(#dg)"/></svg>
</div>
<script>${qr}</script>
<script>window.__WRAPPED__ = ${payload}; window.__HOSTED__ = ${hosted}; window.__LAN__ = ${lan};</script>
<script>window.__DOSSIER__ = ${dossier};</script>
<script>${app}</script>
</body>
</html>`;
}
