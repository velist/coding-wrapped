import { randomBytes } from "node:crypto";
import { createRequire } from "node:module";
import { isIPv4 } from "node:net";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

type Interfaces = Record<string, { address: string; family: string | number; internal: boolean }[] | undefined>;

const VIRTUAL = /^(?:utun|tun|tap|wg|ppp|awdl|llw|bridge|br-|veth|vnet|vmnet|vbox|docker|tailscale|zt[a-z0-9]|vethernet|hamachi)|vpn|virtualbox|vmware|zerotier/i;
const WIFI = /^(?:wi-?fi|wlan|wl[a-z]|en0$|无线)/i;
const PRIVATE = /^(?:192\.168\.|10\.|172\.(?:1[6-9]|2\d|3[01])\.)/;

function collectAddresses(preferred: string | undefined, nets: Interfaces): string[] {
  const candidates = new Map<string, number>();
  for (const [name, list] of Object.entries(nets)) {
    for (const net of list ?? []) {
      const family = String(net.family);
      if (family !== "IPv4" && family !== "4") continue;
      const ip = net.address;
      if (net.internal || !isIPv4(ip) || /^(?:0\.|127\.|169\.254\.)/.test(ip)) continue;
      if (ip === preferred) {
        candidates.set(ip, -1);
      } else if (!VIRTUAL.test(name) && PRIVATE.test(ip)) {
        candidates.set(ip, WIFI.test(name) ? 0 : 1);
      }
    }
  }
  return [...candidates.keys()].sort((a, b) => candidates.get(a)! - candidates.get(b)!);
}

function readInterfaces(): Interfaces {
  try {
    return os.networkInterfaces();
  } catch {
    // An interface may vanish while the OS is enumerating it during a handoff.
    return {};
  }
}

export function lanAddresses(preferred?: string, nets: Interfaces = readInterfaces()): string[] {
  const addresses = collectAddresses(preferred, nets);
  if (preferred && !addresses.includes(preferred)) {
    throw new Error("--lan-ip 需要填写这台电脑的网卡 IPv4 地址。Use this computer's LAN IPv4 address.");
  }
  return addresses;
}

/** A pinned address can disappear during a Wi-Fi handoff, then come back. */
export function watchLanAddresses(
  preferred: string | undefined,
  initial: string[],
  onChange: (addresses: string[]) => void,
): () => void {
  let current = initial;
  const timer = setInterval(() => {
    const next = collectAddresses(preferred, readInterfaces());
    if (next.length === current.length && next.every((ip, i) => ip === current[i])) return;
    current = next;
    onChange(next);
  }, 2000);
  timer.unref();
  return () => clearInterval(timer);
}

export function lanIPv4(): string | null {
  return lanAddresses()[0] ?? null;
}

export function makeAccessToken(): string {
  return randomBytes(16).toString("base64url");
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
    path.join(here, "..", "..", "vendor", "qrcode.js"),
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
  const quiet = 4;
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
    // Keep the code dark on light, including in dark terminal themes.
    lines.push(process.stdout.isTTY ? "\x1b[30;107m" + line + "\x1b[0m" : line);
  }
  return lines.join("\n");
}
