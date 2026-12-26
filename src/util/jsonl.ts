import { spawnSync } from "node:child_process";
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

export function readMaybeZstdJsonl(filePath: string, warnings?: string[]): unknown[] {
  if (!/\.zstd?$/.test(filePath)) return readJsonlFile(filePath);
  const buf = readBuffer(filePath);
  if (!buf) return [];
  if (typeof zlib.zstdDecompressSync !== "function") {
    const result = spawnSync("zstd", ["-dcq"], { input: buf, maxBuffer: 256 * 1024 * 1024 });
    if (result.error) warnings?.push("zstd-unsupported");
    else if (result.status !== 0) warnings?.push("zstd-unreadable");
    return result.stdout ? parseJsonlText(result.stdout.toString("utf8")) : [];
  }

  // DSH appends independent frames. Some Node releases decode just one per call.
  const frames: Buffer[] = [];
  let offset = 0;
  try {
    while (offset < buf.length) {
      const frame = zlib.zstdDecompressSync(buf.subarray(offset), { info: true }) as unknown as {
        buffer: Buffer; engine: { bytesWritten: number };
      };
      const consumed = frame.engine.bytesWritten;
      if (!consumed) throw new Error("Incomplete zstd frame");
      frames.push(frame.buffer);
      offset += consumed;
    }
  } catch {
    warnings?.push("zstd-unreadable");
  }
  return parseJsonlText(Buffer.concat(frames).toString("utf8"));
}

export function parseRecord(value: unknown): Record<string, unknown> | null {
  if (value instanceof Uint8Array) value = Buffer.from(value).toString("utf8");
  if (typeof value !== "string") return asRecord(value);
  try {
    return asRecord(JSON.parse(value.replace(/^\uFEFF/, "")));
  } catch {
    return null;
  }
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
