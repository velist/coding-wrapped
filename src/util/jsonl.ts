import zlib from "node:zlib";
import { readBuffer, readText } from "./fs.js";

export function parseJsonlText(text: string): unknown[] {
  const rows: unknown[] = [];
  let start = 0;
  for (let i = 0; i <= text.length; i++) {
    if (i === text.length || text.charCodeAt(i) === 10) {
      let line = text.slice(start, i);
      if (line.endsWith("\r")) line = line.slice(0, -1);
      start = i + 1;
      const trimmed = line.trim();
      if (!trimmed) continue;
      try {
        rows.push(JSON.parse(trimmed));
      } catch {
        // Corrupt lines are skipped so one bad record never aborts a scan.
      }
    }
  }
  return rows;
}

export function readJsonlFile(filePath: string): unknown[] {
  const text = readText(filePath);
  if (text == null) return [];
  return parseJsonlText(text);
}

export function readMaybeZstdJsonl(filePath: string): unknown[] {
  if (filePath.endsWith(".zst")) {
    const buf = readBuffer(filePath);
    if (!buf) return [];
    const z = zlib as typeof zlib & {
      zstdDecompressSync?: (input: Buffer) => Buffer;
    };
    if (typeof z.zstdDecompressSync !== "function") return [];
    try {
      return parseJsonlText(z.zstdDecompressSync(buf).toString("utf8"));
    } catch {
      return [];
    }
  }
  return readJsonlFile(filePath);
}

export function asRecord(value: unknown): Record<string, unknown> | null {
  if (value && typeof value === "object" && !Array.isArray(value)) {
    return value as Record<string, unknown>;
  }
  return null;
}

export function num(value: unknown): number {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim() && Number.isFinite(Number(value))) {
    return Number(value);
  }
  return 0;
}

export function str(value: unknown): string {
  return typeof value === "string" ? value : "";
}
