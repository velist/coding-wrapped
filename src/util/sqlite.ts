import { createRequire } from "node:module";

export interface ReadonlyDb {
  prepare(sql: string): {
    all(...params: unknown[]): unknown[];
    get(...params: unknown[]): unknown;
  };
  close(): void;
}

export function openReadonlySqlite(filePath: string): ReadonlyDb | null {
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
  try {
    const row = db
      .prepare(
        "SELECT name FROM sqlite_master WHERE type = 'table' AND name = ? LIMIT 1",
      )
      .get(name) as { name?: string } | undefined;
    return Boolean(row?.name);
  } catch {
    return false;
  }
}
