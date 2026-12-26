import http from "node:http";
import { renderHtml, type HtmlOptions } from "./html.js";
import type { WrappedReport } from "./types.js";

export interface LocalServer {
  url: string;
  port: number;
  close(): Promise<void>;
}

export interface ServerOptions extends HtmlOptions {
  host?: string;
  token?: string | null;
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
  const html = renderHtml(report, { hosted: options.hosted });
  const desktop = token && options.lanAddresses?.length ? renderHtml(report, options) : html;
  const server = http.createServer((req, res) => {
    const url = req.url || "/";
    if (token && requestToken(url) !== token) {
      res.writeHead(401, {
        "content-type": "text/plain; charset=utf-8",
        "cache-control": "no-store",
      });
      res.end("请用系统相机扫描电脑上本次运行的「手机查看」二维码，或复制包含 ?token= 的完整 LAN 链接。\nScan the current phone QR or copy the full LAN URL including ?token=.");
      return;
    }
    if (url === "/" || url.startsWith("/?")) {
      res.writeHead(200, {
        "content-type": "text/html; charset=utf-8",
        "cache-control": "no-store",
        "x-content-type-options": "nosniff",
        "referrer-policy": "no-referrer",
      });
      res.end(req.socket.remoteAddress === "127.0.0.1" ? desktop : html);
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
        close: () =>
          new Promise((done, fail) => {
            server.close((err) => (err ? fail(err) : done()));
          }),
      });
    });
  });
}
