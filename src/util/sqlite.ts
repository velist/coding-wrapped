import { spawnSync } from "node:child_process";
import { createRequire } from "node:module";
import { devNull } from "node:os";
import path from "node:path";
import type { AdapterScan } from "../types.js";
import { isFile } from "./fs.js";

export interface ReadonlyDb {
  prepare(sql: string): {
    iterate(...params: unknown[]): Iterable<Record<string, unknown>>;
    get(...params: unknown[]): unknown;
  };
  close(): void;
}

export function scanDatabase(file: string, scan: AdapterScan, read: (db: ReadonlyDb) => void) {
  if (!isFile(file)) return;
  scan.detected = true;
  const db = openReadonlySqlite(file);
  if (!db) {
    scan.warnings.push("db-unreadable");
    return;
  }
  try {
    read(db);
  } catch {
    scan.warnings.push("db-skipped");
  } finally {
    db.close();
  }
}

// Node 20 has no node:sqlite. Use the system CLI in read-only, safe mode when available.
function sqliteCli(filePath: string): ReadonlyDb {
  const args = ["-init", devNull, "-safe", "-batch", "-readonly", "-json", "--", path.resolve(filePath)];
  return {
    prepare(sql) {
      function query(...params: unknown[]) {
        // These queries use only anonymous parameters. Keep arbitrary identifiers out of SQL syntax.
        let index = 0;
        const statement = sql.replace(/\?/g, () => {
          const value = params[index++];
          if (typeof value === "number" && Number.isFinite(value)) return String(value);
          if (typeof value !== "string") throw new Error("Invalid SQLite parameter");
          return "CAST(X'" + Buffer.from(value).toString("hex") + "' AS TEXT)";
        });
        const result = spawnSync("sqlite3", args, {
          input: statement + ";\n", encoding: "utf8", maxBuffer: 128 * 1024 * 1024,
        });
        if (result.error || result.status !== 0) throw new Error("SQLite query failed");
        return result.stdout ? JSON.parse(result.stdout) as Record<string, unknown>[] : [];
      }
      return { iterate: query, get: (...params) => query(...params)[0] };
    },
    close() {}, // Each process closes its own handle.
  };
}

export function openReadonlySqlite(filePath: string): ReadonlyDb | null {
  const [major, minor] = process.versions.node.split(".").map(Number);
  if (major < 22 || (major === 22 && minor < 13) || (major === 23 && minor < 6)) return sqliteCli(filePath);
  try {
    const require = createRequire(import.meta.url);
    const sqlite = require("node:sqlite") as {
      DatabaseSync: new (
        path: string,
        options?: { readOnly?: boolean },
      ) => ReadonlyDb & { exec(sql: string): void };
    };
    const db = new sqlite.DatabaseSync(filePath, { readOnly: true });
    try {
      db.exec("PRAGMA query_only = ON");
    } catch {
      // query_only is best-effort; readOnly already blocks writes.
    }
    return db;
  } catch {
    return null;
  }
}

export function tableExists(db: ReadonlyDb, name: string): boolean {
  const query = db.prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name = ? LIMIT 1");
  return Boolean(query.get(name));
}
