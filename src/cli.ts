#!/usr/bin/env node
import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { scanAll } from "./adapters/index.js";
import { demoReport } from "./demo.js";
import { renderHtml } from "./html.js";
import { lanIPv4, makeAccessToken, renderTerminalQr } from "./lan.js";
import { startServer } from "./server.js";
import { buildReport } from "./stats.js";
import type { WrappedReport } from "./types.js";

const STAR_URL = "https://github.com/velist/coding-wrapped";

interface Args {
  year: number;
  demo: boolean;
  open: boolean;
  port: number;
  out: string | null;
  help: boolean;
  home: string;
  lan: boolean;
}

function parseArgs(argv: string[]): Args {
  const args: Args = {
    year: 2026,
    demo: false,
    open: true,
    port: 0,
    out: null,
    help: false,
    home: process.env.CODING_WRAPPED_HOME || os.homedir(),
    lan: false,
  };
  for (let i = 0; i < argv.length; i++) {
    const token = argv[i];
    if (token === "--help" || token === "-h") args.help = true;
    else if (token === "--demo") args.demo = true;
    else if (token === "--no-open") args.open = false;
    else if (token === "--lan") args.lan = true;
    else if (token === "--year") args.year = Number(argv[++i] || 2026);
    else if (token === "--port") args.port = Number(argv[++i] || 0);
    else if (token === "--out") args.out = argv[++i] || null;
    else if (token === "--home") args.home = argv[++i] || args.home;
  }
  if (!Number.isFinite(args.year)) args.year = 2026;
  if (!Number.isFinite(args.port)) args.port = 0;
  return args;
}

function helpText(): string {
  return `coding-wrapped — 100% local 2026 Coding Agent year-end review

Usage:
  npx coding-wrapped-2026 [options]
  npx coding-wrapped-2026 --lan   (same Wi-Fi / LAN required)
  npx coding-wrapped-2026 --demo

  npx --yes https://github.com/velist/coding-wrapped/releases/download/v1.0.0/coding-wrapped-2026-1.0.0.tgz
  npx --yes https://github.com/velist/coding-wrapped/releases/download/v1.0.0/coding-wrapped-2026-1.0.0.tgz --lan   (same Wi-Fi / LAN required)
  npx --yes https://github.com/velist/coding-wrapped/releases/download/v1.0.0/coding-wrapped-2026-1.0.0.tgz --demo

Options:
  --demo           Load sample 2026 data (示例数据 / DEMO DATA)
  --lan            Bind on the LAN and print a phone QR code with a one-time token (same Wi-Fi / LAN required)
  --year <yyyy>    Year to scan (default: 2026)
  --port <n>       Port (default: ephemeral). Localhost unless --lan
  --no-open        Do not open the browser
  --out <file>     Write a self-contained offline HTML file
  --home <dir>     Override home directory (testing)
  -h, --help       Show this help

Privacy: logs stay on this machine. No network, no telemetry.
Star: ${STAR_URL}
`;
}

function formatTokens(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
  return String(n);
}

function printSummary(report: WrappedReport) {
  const agents = report.agentsDetected.map((a) => a.label).join(", ") || "none";
  console.log("");
  console.log(`  ${report.year} Coding Agent 年度盘点${report.demo ? "  ·  示例数据" : ""}`);
  console.log(`  Agents     ${agents}`);
  console.log(`  Tokens     ${formatTokens(report.totals.tokens)}`);
  console.log(`  Sessions   ${report.totals.sessions}`);
  console.log(`  Favorite   ${report.favoriteAgent?.name ?? "—"} · ${report.favoriteModel}`);
  console.log(`  Persona    ${report.persona.zh}`);
  if (report.coverageStart && report.coverageEnd) {
    console.log(`  Coverage   ${report.coverageStart} → ${report.coverageEnd}`);
  }
  console.log("  Privacy    local only · no network · no telemetry");
  console.log("");
}

function printStar() {
  console.log(`  喜欢的话去 GitHub 点个 Star ⭐  ${STAR_URL}`);
}

function openBrowser(url: string) {
  const platform = process.platform;
  const command = platform === "darwin" ? "open" : platform === "win32" ? "cmd" : "xdg-open";
  const args = platform === "win32" ? ["/c", "start", "", url] : [url];
  try {
    const child = spawn(command, args, { stdio: "ignore", detached: true });
    child.unref();
  } catch {
    console.log(`  Open ${url}`);
  }
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args.help) {
    process.stdout.write(helpText());
    return;
  }

  const report = args.demo
    ? demoReport(args.year)
    : buildReport(scanAll({ home: args.home, year: args.year }), args.year, false);

  printSummary(report);

  if (args.out) {
    const html = renderHtml(report);
    fs.writeFileSync(path.resolve(args.out), html);
    console.log(`  Wrote ${path.resolve(args.out)}`);
    printStar();
    return;
  }

  if (args.lan) {
    const token = makeAccessToken();
    const ip = lanIPv4();
    const server = await startServer(report, args.port, { host: "0.0.0.0", token });
    const phoneUrl = ip
      ? `http://${ip}:${server.port}/?token=${token}`
      : `http://127.0.0.1:${server.port}/?token=${token}`;
    console.log(`  H5  ${server.url}?token=${token}`);
    if (ip) {
      console.log(`  LAN ${phoneUrl}`);
      console.log("");
      console.log(renderTerminalQr(phoneUrl));
      console.log("");
      console.log("  提示：请确保手机和电脑连接同一个 Wi-Fi / 局域网后再扫码。");
      console.log("  Tip: Make sure your phone and computer are on the same Wi-Fi / local network before scanning.");
      console.log("  用手机扫上面的码。同一 Wi-Fi 下没有 token 打不开。");
    } else {
      console.log("  没找到局域网 IPv4，先用本机地址打开。");
      console.log("  提示：请确保手机和电脑连接同一个 Wi-Fi / 局域网后再扫码。");
      console.log("  Tip: Make sure your phone and computer are on the same Wi-Fi / local network before scanning.");
    }
    printStar();
    if (args.open) openBrowser(`${server.url}?token=${token}`);
    const shutdown = () => {
      server.close().finally(() => process.exit(0));
    };
    process.on("SIGINT", shutdown);
    process.on("SIGTERM", shutdown);
    return;
  }

  const server = await startServer(report, args.port);
  console.log(`  H5  ${server.url}`);
  console.log("  手机同 Wi-Fi 扫码查看：加上 --lan 参数。请确保手机和电脑连接同一个 Wi-Fi / 局域网。");
  console.log("  Tip: pass --lan to show a QR code for your phone. Phone and computer must be on the same Wi-Fi / local network.");
  printStar();
  if (args.open) openBrowser(server.url);

  const shutdown = () => {
    server.close().finally(() => process.exit(0));
  };
  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
