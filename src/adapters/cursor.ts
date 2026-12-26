import path from "node:path";
import type { AgentAdapter, ScanOptions, SessionRecord } from "../types.js";
import { isDir, isFile, listDir, readText, walkFiles } from "../util/fs.js";
import { asRecord, num, readJsonlFile, str } from "../util/jsonl.js";
import { countPhrases, extractUserText } from "../util/phrases.js";
import { cursorStateDb } from "../util/paths.js";
import { openReadonlySqlite, tableExists } from "../util/sqlite.js";
import { inYear, parseTime } from "../util/time.js";
import { addUsage, makeSession, noteCoverage, safeScan, touch } from "./common.js";

function decodeValue(value: unknown): unknown {
  if (typeof value === "string") {
    try {
      return JSON.parse(value);
    } catch {
      return value;
    }
  }
  if (value instanceof Uint8Array) {
    try {
      return JSON.parse(Buffer.from(value).toString("utf8"));
    } catch {
      return null;
    }
  }
  return value;
}

function scanIde(options: ScanOptions, scan: ReturnType<typeof safeScan>, seen: Set<string>) {
  const dbPath = cursorStateDb(options.home, options.platform ?? process.platform, options.env ?? process.env);
  if (!isFile(dbPath)) return;
  const db = openReadonlySqlite(dbPath);
  if (!db) {
    scan.warnings.push("cursor-db-unreadable");
    return;
  }
  try {
    if (!tableExists(db, "cursorDiskKV")) return;
    scan.detected = true;
    // Never read ItemTable: it can hold auth tokens.
    const composers = db
      .prepare("SELECT key, value FROM cursorDiskKV WHERE key LIKE 'composerData:%'")
      .all() as { key: string; value: unknown }[];
    for (const row of composers) {
      const data = asRecord(decodeValue(row.value));
      if (!data) continue;
      const id = str(data.composerId) || row.key.slice("composerData:".length);
      const created = parseTime(data.createdAt) ?? parseTime(data.lastUpdatedAt);
      const updated = parseTime(data.lastUpdatedAt) ?? created;
      if (!created && !updated) continue;
      const stamps = [created, updated].filter((ms): ms is number => ms != null);
      if (!stamps.some((ms) => inYear(ms, options.year))) continue;
      const session = makeSession("cursor", id, created ?? updated ?? 0);
      const modelConfig = asRecord(data.modelConfig);
      session.model = str(modelConfig?.modelName) || str(data.model) || "cursor";
      const headers = Array.isArray(data.fullConversationHeadersOnly)
        ? data.fullConversationHeadersOnly
        : [];
      for (const header of headers) {
        const h = asRecord(header);
        if (!h) continue;
        if (num(h.type) === 1) session.prompts += 1;
        session.turns += 1;
      }
      if (created) touch(session, created);
      if (updated) touch(session, updated);
      noteCoverage(scan, created);
      noteCoverage(scan, updated);

      const bubbles = db
        .prepare("SELECT key, value FROM cursorDiskKV WHERE key LIKE ?")
        .all(`bubbleId:${id}:%`) as { key: string; value: unknown }[];
      for (const bubbleRow of bubbles) {
        const bubble = asRecord(decodeValue(bubbleRow.value));
        if (!bubble) continue;
        const at = parseTime(bubble.createdAt) ?? parseTime(bubble.timestamp);
        if (at && inYear(at, options.year)) {
          touch(session, at);
          noteCoverage(scan, at);
        }
        const tokenCount = asRecord(bubble.tokenCount);
        const input = num(tokenCount?.inputTokens);
        const output = num(tokenCount?.outputTokens);
        if (input || output) {
          addUsage(session, { input, output, cacheRead: 0, cacheWrite: 0 });
        }
        if (num(bubble.type) === 1) {
          const text = extractUserText(bubble.text ?? bubble.richText);
          const phrases = countPhrases(text);
          session.polite += phrases.polite;
          session.pushback += phrases.pushback;
        }
      }
      scan.sessions.push(session);
      seen.add(id);
    }
  } finally {
    db.close();
  }
}

function scanCli(options: ScanOptions, scan: ReturnType<typeof safeScan>, seen: Set<string>) {
  const chats = path.join(options.home, ".cursor", "chats");
  const projects = path.join(options.home, ".cursor", "projects");
  if (isDir(chats)) {
    scan.detected = true;
    for (const workspace of listDir(chats)) {
      const workspaceDir = path.join(chats, workspace);
      if (!isDir(workspaceDir)) continue;
      for (const sessionId of listDir(workspaceDir)) {
        const dir = path.join(workspaceDir, sessionId);
        if (!isDir(dir) || seen.has(sessionId)) continue;
        const metaRaw = readText(path.join(dir, "meta.json"));
        let created: number | null = null;
        if (metaRaw) {
          try {
            const meta = asRecord(JSON.parse(metaRaw));
            created = parseTime(meta?.createdAt) ?? parseTime(meta?.created) ?? parseTime(meta?.timestamp);
          } catch {
            created = null;
          }
        }
        const store = path.join(dir, "store.db");
        const session = makeSession("cursor", sessionId, created ?? 0);
        if (isFile(store)) {
          const db = openReadonlySqlite(store);
          if (db) {
            try {
              // Best-effort: some CLI stores keep a messages table; ignore unknown schemas.
              if (tableExists(db, "messages")) {
                const rows = db.prepare("SELECT * FROM messages").all() as Record<string, unknown>[];
                for (const row of rows) {
                  const at = parseTime(row.createdAt ?? row.timestamp ?? row.ts);
                  if (at) {
                    if (!created) created = at;
                    if (inYear(at, options.year)) touch(session, at);
                  }
                  const role = str(row.role);
                  if (role === "user") {
                    session.prompts += 1;
                    const phrases = countPhrases(extractUserText(row.content ?? row.text));
                    session.polite += phrases.polite;
                    session.pushback += phrases.pushback;
                  }
                  session.turns += 1;
                }
              }
            } catch {
              scan.warnings.push("cursor-cli-store-skipped");
            } finally {
              db.close();
            }
          }
        }
        if (created && inYear(created, options.year)) {
          touch(session, created);
          noteCoverage(scan, created);
          scan.sessions.push(session);
          seen.add(sessionId);
        } else if (session.activity.some((ms) => inYear(ms, options.year))) {
          scan.sessions.push(session);
          seen.add(sessionId);
        }
      }
    }
  }

  const transcripts = walkFiles(
    projects,
    (full, name) => name.endsWith(".jsonl") && full.includes(`${path.sep}agent-transcripts${path.sep}`),
    6,
  );
  if (transcripts.length) scan.detected = true;
  for (const file of transcripts) {
    const id = path.basename(file, ".jsonl");
    if (seen.has(id)) continue;
    const session = makeSession("cursor", id, 0);
    for (const row of readJsonlFile(file)) {
      const rec = asRecord(row);
      if (!rec) continue;
      const at = parseTime(rec.timestamp) ?? parseTime(asRecord(rec.message)?.createdAt);
      if (str(rec.role) === "user") {
        session.prompts += 1;
        const phrases = countPhrases(extractUserText(rec.message ?? rec));
        session.polite += phrases.polite;
        session.pushback += phrases.pushback;
      }
      session.turns += 1;
      if (at && inYear(at, options.year)) {
        touch(session, at);
        noteCoverage(scan, at);
      }
    }
    if (session.activity.length) {
      scan.sessions.push(session);
      seen.add(id);
    }
  }
}

export const cursorAdapter: AgentAdapter = {
  id: "cursor",
  label: "Cursor",
  scan(options: ScanOptions) {
    return safeScan("cursor", options, (scan) => {
      const seen = new Set<string>();
      scanIde(options, scan, seen);
      scanCli(options, scan, seen);
    });
  },
};
