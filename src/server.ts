import http from "node:http";
import { renderHtml } from "./html.js";
import type { WrappedReport } from "./types.js";

export interface LocalServer {
  url: string;
  port: number;
  close(): Promise<void>;
}

export function startServer(report: WrappedReport, port = 0): Promise<LocalServer> {
  const html = renderHtml(report);
  const server = http.createServer((req, res) => {
    const url = req.url || "/";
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

  return new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(port, "127.0.0.1", () => {
      const address = server.address();
      if (!address || typeof address === "string") {
        reject(new Error("Failed to bind local server"));
        return;
      }
      resolve({
        url: `http://127.0.0.1:${address.port}/`,
        port: address.port,
        close: () =>
          new Promise((done, fail) => {
            server.close((err) => (err ? fail(err) : done()));
          }),
      });
    });
  });
}
