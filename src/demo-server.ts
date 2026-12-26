#!/usr/bin/env node
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { demoReport } from "./demo.js";
import { renderHtml } from "./html.js";

const port = Number(process.env.PORT || 3000);
const html = renderHtml(demoReport(2026), { hosted: true });

function ogPath(): string | null {
  const here = path.dirname(fileURLToPath(import.meta.url));
  const candidates = [
    path.join(process.cwd(), "public", "og.jpg"),
    path.join(here, "..", "public", "og.jpg"),
    path.join(here, "public", "og.jpg"),
  ];
  return candidates.find((file) => fs.existsSync(file)) ?? null;
}

const server = http.createServer((req, res) => {
  const url = req.url || "/";
  if (url === "/og.jpg") {
    const file = ogPath();
    if (!file) {
      res.writeHead(404);
      res.end("Not found");
      return;
    }
    res.writeHead(200, { "content-type": "image/jpeg", "cache-control": "public, max-age=3600" });
    fs.createReadStream(file).pipe(res);
    return;
  }
  if (url === "/" || url.startsWith("/?")) {
    res.writeHead(200, {
      "content-type": "text/html; charset=utf-8",
      "cache-control": "no-store",
      "x-content-type-options": "nosniff",
    });
    res.end(html);
    return;
  }
  res.writeHead(404, { "content-type": "text/plain; charset=utf-8" });
  res.end("Not found");
});

server.listen(port, "0.0.0.0", () => {
  console.log(`coding-wrapped demo http://127.0.0.1:${port}/`);
});
