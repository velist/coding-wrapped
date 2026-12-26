import http from "node:http";
import { gzipSync } from "node:zlib";
import { renderHtml, type HtmlOptions } from "./html.js";
import type { WrappedReport } from "./types.js";

export interface LocalServer {
  url: string;
  port: number;
  setLanAddresses(addresses: string[]): void;
  close(): Promise<void>;
}

type LanResult = "sent" | "opened" | "denied";

export interface ServerOptions extends HtmlOptions {
  host?: string;
  token?: string | null;
  onLanRequest?: (result: LanResult) => void;
}

function requestToken(reqUrl: string): string | null {
  try {
    return new URL(reqUrl, "http://127.0.0.1").searchParams.get("token");
  } catch {
    return null;
  }
}

export function startServer(
  report: WrappedReport,
  port = 0,
  options: ServerOptions = {},
): Promise<LocalServer> {
  const host = options.host ?? "127.0.0.1";
  const token = options.token ?? null;
  const html = Buffer.from(renderHtml(report, { hosted: options.hosted, phoneView: !!token }));
  const compressed = token ? gzipSync(html) : null;
  let desktop: Buffer | undefined;
  let addresses = options.lanAddresses ?? [];
  let lastRequest: { address: string; result: LanResult } | null = null;
  const server = http.createServer((req, res) => {
    const url = req.url || "/";
    const path = url.split("?", 1)[0];
    const local = req.socket.remoteAddress === "127.0.0.1";
    const address = req.socket.localAddress;
    const denied = token && requestToken(url) !== token;
    function record(result: LanResult) {
      // Never count a preview on this computer as a successful phone scan.
      if (!token || local || !address || address === req.socket.remoteAddress || !addresses.includes(address)) return;
      lastRequest = { address, result };
      options.onLanRequest?.(result);
    }
    if (token && path === "/" && req.method === "GET") {
      res.once("finish", () => record(denied ? "denied" : "sent"));
    }
    if (denied) {
      res.writeHead(401, {
        "content-type": "text/plain; charset=utf-8",
        "cache-control": "no-store",
      });
      res.end("已连到电脑，但链接不完整或已过期。请重新扫描电脑上「用手机看我的小票」里的二维码，或复制包含 ?token= 的完整 LAN 链接。\nConnected, but this link is incomplete or expired. Scan the current phone QR or copy the full LAN URL including ?token=.");
      return;
    }
    if (token && local && path === "/lan-status") {
      res.writeHead(200, {
        "content-type": "application/json; charset=utf-8",
        "cache-control": "no-store",
        "x-content-type-options": "nosniff",
      });
      res.end(JSON.stringify({ addresses, lastRequest }));
      return;
    }
    if (token && !local && path === "/lan-ready" && req.method === "POST") {
      record("opened");
      res.writeHead(204, { "cache-control": "no-store" });
      res.end();
      return;
    }
    if (path === "/") {
      let body: Buffer = html;
      if (local && token) {
        desktop ??= Buffer.from(renderHtml(report, { hosted: options.hosted, lanAddresses: addresses }));
        body = desktop;
      } else if (compressed && /(?:^|,)\s*gzip\s*(?:,|$)/i.test(req.headers["accept-encoding"] ?? "")) {
        body = compressed;
        res.setHeader("content-encoding", "gzip");
      }
      res.writeHead(200, {
        "content-type": "text/html; charset=utf-8",
        "content-length": body.length,
        "vary": "Accept-Encoding",
        "cache-control": "no-store",
        "x-content-type-options": "nosniff",
        "referrer-policy": "no-referrer",
      });
      res.end(body);
      return;
    }
    res.writeHead(404, { "content-type": "text/plain; charset=utf-8" });
    res.end("Not found");
  });

  return new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(port, host, () => {
      const address = server.address();
      if (!address || typeof address === "string") {
        reject(new Error("Failed to bind local server"));
        return;
      }
      const shownHost = host === "0.0.0.0" ? "127.0.0.1" : host;
      resolve({
        url: `http://${shownHost}:${address.port}/`,
        port: address.port,
        setLanAddresses(next) {
          addresses = next;
          lastRequest = null;
          desktop = undefined;
        },
        close: () =>
          new Promise((done, fail) => {
            server.close((err) => (err ? fail(err) : done()));
          }),
      });
    });
  });
}
