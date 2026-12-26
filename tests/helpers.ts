import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";

export function tempHome(): string {
  return fs.mkdtempSync(path.join(os.tmpdir(), "coding-wrapped-"));
}

export function write(file: string, contents: string | Buffer) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, contents);
}

export function writeJsonl(file: string, rows: unknown[]) {
  write(file, rows.map((row) => JSON.stringify(row)).join("\n") + "\n");
}

export function makeSqlite(file: string, setup: (db: DatabaseSync) => void) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const db = new DatabaseSync(file);
  setup(db);
  db.close();
}
