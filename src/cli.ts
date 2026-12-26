#!/usr/bin/env node
import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { scanAll } from "./adapters/index.js";
import { demoReport } from "./demo.js";
import { renderHtml } from "./html.js";
import { lanAddresses, makeAccessToken, renderTerminalQr, watchLanAddresses } from "./lan.js";
import { startServer } from "./server.js";
import { buildReport } from "./stats.js";
import type { AdapterScan, SourceMode, WrappedReport } from "./types.js";
import { tokenTotal } from "./util/time.js";

const STAR_URL = "https://github.com/velist/coding-wrapped";

interface Args {
  year: number;
  demo: boolean;
  diagnose: boolean;
  open: boolean;
  port: number;
  out: string | null;
  help: boolean;
  home: string;
  lan: boolean;
  lanIp?: string;
  source: SourceMode;
}

function parseArgs(argv: string[]): Args {
  const args: Args = {
    year: 2026,
    demo: false,
    diagnose: false,
    open: true,
    port: 0,
    out: null,
    help: false,
    home: process.env.CODING_WRAPPED_HOME || os.homedir(),
    lan: false,
    source: "auto",
  };
  for (let i = 0; i < argv.length; i++) {
    const token = argv[i];
    if (token === "--help" || token === "-h") args.help = true;
    else if (token === "--demo") args.demo = true;
    else if (token === "--diagnose") args.diagnose = true;
    else if (token === "--no-open") args.open = false;
    else if (token === "--lan") args.lan = true;
    else if (token === "--lan-ip" || token.startsWith("--lan-ip=")) {
      args.lanIp = token === "--lan-ip" ? argv[++i] : token.slice("--lan-ip=".length);
      if (!args.lanIp) throw new Error("请提供局域网 IPv4，例如 --lan-ip 192.168.1.8");
      args.lan = true;
    } else if (token === "--year") args.year = Number(argv[++i] || 2026);
    else if (token === "--port") args.port = Number(argv[++i] || 0);
    else if (token === "--out") args.out = argv[++i] || null;
    else if (token === "--home") args.home = argv[++i] || args.home;
    else if (token === "--source" || token.startsWith("--source=")) {
      const value = token === "--source" ? argv[++i] : token.slice("--source=".length);
      if (value === "auto" || value === "native" || value === "magpie" || value === "cc-switch") args.source = value;
    }
  }
  if (!Number.isFinite(args.year)) args.year = 2026;
  if (!Number.isFinite(args.port)) args.port = 0;
  return args;
}

function helpText(): string {
  return `coding-wrapped — 100% local 2026 Coding Agent year-end review

Usage:
  npx @velist/coding-wrapped [options]
  npx @velist/coding-wrapped --diagnose
  npx @velist/coding-wrapped --lan   (same Wi-Fi or phone hotspot)
  npx @velist/coding-wrapped --demo

Options:
  --demo           Load sample 2026 data (示例数据 / DEMO DATA)
  --diagnose       Print local coverage and token counts by agent and model, then exit
  --lan            Show a phone QR that updates when the computer switches networks
  --lan-ip <IPv4>  Prefer this computer's Wi-Fi address for the QR (implies --lan)
  --year <yyyy>    Year to scan (default: 2026)
  --port <n>       Port (default: ephemeral). Localhost unless --lan
  --no-open        Do not open the browser
  --out <file>     Write a self-contained offline HTML file
  --home <dir>     Override home directory (testing)
  --source <mode>  Data source: auto, native, magpie, or cc-switch (default: auto)
  -h, --help       Show this help

Privacy: logs stay on this machine. No uploads or telemetry.
Star: ${STAR_URL}
`;
}

function formatTokens(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
  return String(n);
}

function printSummary(report: WrappedReport, scans: AdapterScan[], diagnose: boolean) {
  const agents = report.agentsDetected.map((a) => a.label).join(", ") || "none";
  console.log("");
  console.log(`  ${report.year} Coding Agent 年度盘点${report.demo ? "  ·  示例数据" : ""}`);
  console.log(`  Agents     ${agents}`);
  console.log(`  Tokens     ${formatTokens(report.totals.tokens)}`);
  console.log(`  Sessions   ${report.totals.sessions}`);
  console.log(`  Favorite   ${report.favoriteAgent?.name ?? "—"} · ${report.favoriteModel}`);
  if (report.unattributedTokens) {
    console.log(`  未标明模型  ${formatTokens(report.unattributedTokens)} Tokens · 只计入总量 / unattributed`);
  }
  console.log(`  Persona    ${report.persona.zh}`);
  if (report.coverageStart && report.coverageEnd) {
    console.log(`  Coverage   ${report.coverageStart} → ${report.coverageEnd}`);
  }
  for (const scan of scans) {
    const sourceLabel = scan.source === "magpie" ? " · Magpie" : scan.source === "cc-switch" ? " · CC Switch" : "";
    const scanLabel = scan.label + sourceLabel;
    if (!scan.detected && !scan.warnings.length) {
      if (diagnose) console.log(`  ${scanLabel} · 未找到日志目录 / not found`);
      continue;
    }
    const warnings = new Set(scan.warnings);
    if (warnings.has("db-unreadable") || warnings.has("db-skipped") || warnings.has("zstd-unsupported")) {
      console.log(`  ${scanLabel} · 部分数据库或压缩记录无法读取，建议用 Node.js 22.15+ 或 24+ 重试。`);
    } else if (warnings.has("scan-failed") || warnings.has("zstd-unreadable")) {
      console.log(`  ${scanLabel} · 部分日志读取失败 / incomplete scan`);
    } else if (warnings.has("cross-year-aggregate")) {
      console.log(`  ${scanLabel} · 已跳过无法按年拆分的跨年用量 / skipped cross-year aggregates`);
    } else if (!scan.sessions.length) {
      console.log(`  ${scanLabel} · 找到目录，未读到 ${report.year} 年的有效会话 / no matching sessions`);
    }
    if (diagnose && scan.sessions.length) {
      const detail = buildReport([scan], report.year);
      const { sessions, tokens } = detail.totals;
      console.log(`  ${scanLabel} · ${detail.coverageStart} → ${detail.coverageEnd} · ${sessions} 次会话 · ${tokens} Tokens`);
      for (const model of detail.topModels) console.log(`    ${model.name}  ${model.tokens}`);
      if (detail.unattributedTokens) console.log(`    未标明模型 / unattributed  ${detail.unattributedTokens}`);
      const incomplete = scan.sessions.filter((session) => !tokenTotal(session.tokens)).length;
      if (incomplete) console.log(`    ${incomplete} 次会话只保留了活动记录 / sessions without usage`);
    }
  }
  console.log("  Privacy    local logs · no uploads · no telemetry");
  console.log("");
}

function printStar() {
  console.log(`  喜欢的话去 GitHub 点个 Star ⭐  ${STAR_URL}`);
}

function printPhoneQr(addresses: string[], port: number, token: string) {
  if (!addresses.length) {
    console.log("  等待电脑连接 Wi-Fi 或手机热点，获取地址后会自动显示二维码。");
    console.log("  Waiting for Wi-Fi or a hotspot. The QR will appear automatically.");
    return;
  }
  const urls = addresses.map((ip) => `http://${ip}:${port}/?token=${token}`);
  urls.forEach((link, i) => console.log(`  ${i ? "备用" : "手机"} LAN ${link}`));
  console.log(renderTerminalQr(urls[0]));
  console.log("  同一 Wi-Fi 或电脑连手机热点。保持终端运行，换网后扫最新二维码。");
  console.log("  推荐系统相机或 Google 扫码。微信一直转圈时，请换相机重新扫，在浏览器打开。");
  console.log("  若询问「附近的设备」或「本地网络」，点「继续」并允许。");
  console.log("  Phone: use the camera or Google Lens on the same Wi-Fi or hotspot. Allow local network access.");
  console.log("  If WeChat stalls, rescan with the camera. Keep this terminal open and rescan after switching networks.");
}

function openBrowser(url: string) {
  const platform = process.platform;
  const command = platform === "darwin" ? "open" : platform === "win32" ? "cmd" : "xdg-open";
  const args = platform === "win32" ? ["/c", "start", "", url] : [url];
  try {
    const child = spawn(command, args, { stdio: "ignore", detached: true });
    child.on("error", () => console.log(`  Open ${url}`));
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

  const env = args.home === os.homedir() ? process.env : {};
  const scans = args.demo ? [] : scanAll({ home: args.home, year: args.year, env, source: args.source });
  const report = args.demo
    ? demoReport(args.year)
    : buildReport(scans, args.year, false);

  printSummary(report, scans, args.diagnose);
  if (args.diagnose && !args.out) return;

  if (args.out) {
    const html = renderHtml(report);
    fs.writeFileSync(path.resolve(args.out), html);
    console.log(`  Wrote ${path.resolve(args.out)}`);
    printStar();
    return;
  }

  // The computer may have finished joining a hotspot while we were scanning logs.
  const addresses = args.lan ? lanAddresses(args.lanIp) : [];
  const token = args.lan ? makeAccessToken() : null;
  const server = await startServer(report, args.port, {
    host: token ? "0.0.0.0" : "127.0.0.1", token, lanAddresses: addresses,
    onLanRequest(result) {
      const messages = {
        sent: "已向局域网设备发送年度档案。 / Dossier sent to a LAN device.",
        opened: "手机已打开年度档案。 / Dossier opened on the other device.",
        denied: "链接不完整或已失效，请重新扫码。 / Invalid link. Scan again.",
      };
      console.log("  " + messages[result]);
    },
  });
  const url = token ? server.url + "?token=" + token : server.url;
  console.log(`  电脑 H5  ${url}`);
  let stopWatching: (() => void) | undefined;
  if (token) {
    printPhoneQr(addresses, server.port, token);
    stopWatching = watchLanAddresses(args.lanIp, addresses, (next) => {
      server.setLanAddresses(next);
      console.log("\n  网络地址已变化，旧地址可能已失效。 / Network address changed.");
      printPhoneQr(next, server.port, token);
    });
  } else {
    console.log("  手机同 Wi-Fi 查看请加 --lan 参数 / Run with --lan for a phone QR.");
  }
  printStar();
  if (args.open) openBrowser(url);

  const shutdown = () => {
    stopWatching?.();
    server.close().finally(() => process.exit(0));
  };
  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
