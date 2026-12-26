import { randomBytes } from "node:crypto";
import { createRequire } from "node:module";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

export function lanIPv4(): string | null {
  const nets = os.networkInterfaces();
  const found: string[] = [];
  for (const list of Object.values(nets)) {
    for (const net of list ?? []) {
      const family = String(net.family);
      if (family !== "IPv4" && family !== "4") continue;
      if (net.internal) continue;
      found.push(net.address);
    }
  }
  const preferred = found.find(
    (ip) =>
      ip.startsWith("192.168.") ||
      ip.startsWith("10.") ||
      /^172\.(1[6-9]|2\d|3[0-1])\./.test(ip),
  );
  return preferred ?? found[0] ?? null;
}

export function makeAccessToken(): string {
  return randomBytes(9).toString("base64url");
}

type QrFactory = {
  (typeNumber: number, level: string): {
    addData(data: string): void;
    make(): void;
    getModuleCount(): number;
    isDark(row: number, col: number): boolean;
  };
};

function loadQr(): QrFactory {
  const require = createRequire(import.meta.url);
  const here = path.dirname(fileURLToPath(import.meta.url));
  const candidates = [
    path.join(here, "vendor", "qrcode.js"),
    path.join(here, "..", "vendor", "qrcode.js"),
    path.join(process.cwd(), "vendor", "qrcode.js"),
  ];
  for (const file of candidates) {
    try {
      const loaded = require(file) as QrFactory | { default?: QrFactory };
      const factory = typeof loaded === "function" ? loaded : loaded.default;
      if (typeof factory === "function") return factory;
    } catch {
      // try the next candidate
    }
  }
  throw new Error("QR library missing");
}

export function renderTerminalQr(text: string): string {
  const qrcode = loadQr();
  const qr = qrcode(0, "M");
  qr.addData(text);
  qr.make();
  const n = qr.getModuleCount();
  const quiet = 2;
  const size = n + quiet * 2;
  const dark = (r: number, c: number) => {
    const rr = r - quiet;
    const cc = c - quiet;
    if (rr < 0 || cc < 0 || rr >= n || cc >= n) return false;
    return qr.isDark(rr, cc);
  };
  const lines: string[] = [];
  for (let r = 0; r < size; r += 2) {
    let line = "";
    for (let c = 0; c < size; c++) {
      const top = dark(r, c);
      const bot = r + 1 < size ? dark(r + 1, c) : false;
      line += top && bot ? "█" : top ? "▀" : bot ? "▄" : " ";
    }
    lines.push(line);
  }
  return lines.join("\n");
}
