import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import type { WrappedReport } from "./types.js";
import { assertReportPrivacy } from "./privacy.js";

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

export function renderHtml(report: WrappedReport): string {
  const leaks = assertReportPrivacy(report);
  if (leaks.length) {
    throw new Error("Refusing to render a report that still contains private paths or secrets.");
  }
  const css = fs.readFileSync(findFile("web/styles.css"), "utf8");
  const app = fs.readFileSync(findFile("web/app.js"), "utf8");
  const qr = fs.readFileSync(findFile("vendor/qrcode.js"), "utf8");
  const payload = JSON.stringify(report).replace(/</g, "\\u003c");
  return `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${report.year} Coding Agent Wrapped</title>
<style>${css}</style>
</head>
<body>
<div class="desk">
  <div class="stage" id="stage">
    <div class="viewport" id="viewport">
      <div class="track" id="track"></div>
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
<script>window.__WRAPPED__ = ${payload};</script>
<script>${app}</script>
</body>
</html>`;
}
