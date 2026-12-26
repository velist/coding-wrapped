import path from "node:path";
import type { AdapterScan, AgentAdapter, ScanOptions, SessionRecord } from "../types.js";
import { isDir, readText, walkFiles } from "../util/fs.js";
import { asRecord, num, parseRecord, readJsonlFile, str } from "../util/jsonl.js";
import { cursorStateDb } from "../util/paths.js";
import { scanDatabase, tableExists } from "../util/sqlite.js";
import { inYear, parseTime, tokenTotal } from "../util/time.js";
import { addPrompt, addUsage, makeSession, messageUsage, safeScan, touch } from "./common.js";

function ingest(
  session: SessionRecord,
  row: Record<string, unknown>,
  fallback: number | null,
  year: number,
) {
  const msg = asRecord(row.message) ?? row;
  const at = parseTime(row.timestamp ?? row.createdAt ?? row.ts ?? msg.createdAt ?? msg.timestamp) ?? fallback;
  if (!at || !inYear(at, year)) return;
  const role = str(row.role) || str(msg.role);
  if (role === "user" || row.type === 1) {
    addPrompt(session, row.text ?? row.richText ?? msg);
  } else if (role === "assistant" || row.type === 2 || row.tokenCount) {
    const count = asRecord(row.tokenCount ?? msg.usage ?? row.usage);
    const model = str(count?.model) || str(asRecord(row.modelInfo)?.modelName) ||
      str(msg.model) || str(row.model);
    if (count) {
      const usage = "inputTokens" in count || "outputTokens" in count ? {
        input: num(count.inputTokens),
        output: num(count.outputTokens),
        cacheRead: 0,
        cacheWrite: 0,
      } : messageUsage(count);
      if (usage) addUsage(session, usage, model);
    }
    session.turns += 1;
  } else return;
  touch(session, at);
}

function scanIde(options: ScanOptions, scan: AdapterScan, sessions: Map<string, SessionRecord>) {
  const dbPath = cursorStateDb(options.home, options.platform ?? process.platform, options.env ?? {});
  scanDatabase(dbPath, scan, (db) => {
    if (!tableExists(db, "cursorDiskKV")) return;
    // Limit queries to conversations. ItemTable contains unrelated authentication data.
    const composers = db.prepare("SELECT key, value FROM cursorDiskKV WHERE key GLOB 'composerData:*'");
    const bubbles = db.prepare("SELECT key, value FROM cursorDiskKV WHERE key >= ? AND key < ?");
    for (const row of composers.iterate()) {
      const data = parseRecord(row.value);
      if (!data) continue;
      const id = str(data.composerId) || str(row.key).slice("composerData:".length);
      const created = parseTime(data.createdAt);
      const updated = parseTime(data.lastUpdatedAt);
      const fallback = created ?? updated;
      const session = makeSession("cursor", id, 0);
      const headers = new Map<string, Record<string, unknown>>();
      if (Array.isArray(data.fullConversationHeadersOnly)) {
        for (const item of data.fullConversationHeadersOnly) {
          const header = asRecord(item);
          if (header) headers.set(str(header.bubbleId) || String(headers.size), header);
        }
      }
      const prefix = "bubbleId:" + id;
      for (const row of bubbles.iterate(prefix + ":", prefix + ";")) {
        const bubble = parseRecord(row.value);
        if (!bubble) continue;
        const key = str(row.key).slice(prefix.length + 1);
        ingest(session, { ...headers.get(key), ...bubble }, fallback, options.year);
        headers.delete(key);
      }
      for (const header of headers.values()) ingest(session, header, fallback, options.year);
      if (!session.activity.length && !(data.conversationState && created && updated && updated > created)) continue;
      if (created && inYear(created, options.year)) touch(session, created);
      if (updated && inYear(updated, options.year)) touch(session, updated);
      if (session.activity.length) sessions.set(id, session);
    }
  });
}

function scanCli(root: string, options: ScanOptions, scan: AdapterScan, sessions: Map<string, SessionRecord>) {
  const chats = path.join(root, "chats");
  const created = new Map<string, number>();
  if (isDir(chats)) scan.detected = true;
  for (const file of walkFiles(chats, (_f, name) => name === "store.db" || name === "meta.json", 3)) {
    const id = path.basename(path.dirname(file));
    if (file.endsWith("meta.json")) {
      const meta = parseRecord(readText(file));
      const at = parseTime(meta?.createdAt ?? meta?.created ?? meta?.timestamp);
      if (at) created.set(id, at);
      continue;
    }
    scanDatabase(file, scan, (db) => {
      let key = id;
      if (tableExists(db, "meta")) {
        const row = asRecord(db.prepare("SELECT CAST(value AS TEXT) AS value FROM meta WHERE key = '0'").get());
        const raw = str(row?.value);
        const meta = parseRecord(/^[a-f0-9]+$/i.test(raw) ? Buffer.from(raw, "hex") : raw);
        key = str(meta?.agentId) || id;
        const at = parseTime(meta?.createdAt);
        if (at) created.set(key, at);
      }
      const session = makeSession("cursor", key, 0);
      if (tableExists(db, "messages")) {
        for (const row of db.prepare("SELECT * FROM messages").iterate()) {
          ingest(session, row, created.get(key) ?? null, options.year);
        }
      } else if (tableExists(db, "blobs")) {
        const blobs = db.prepare("SELECT data FROM blobs WHERE substr(CAST(data AS TEXT), 1, 1) = '{'");
        for (const row of blobs.iterate()) {
          const data = parseRecord(row.data);
          if (data) ingest(session, data, created.get(key) ?? null, options.year);
        }
      }
      keepBest(sessions, session);
    });
  }

  const transcripts = walkFiles(path.join(root, "projects"),
    (file, name) => name.endsWith(".jsonl") && file.includes(path.sep + "agent-transcripts" + path.sep), 6);
  if (transcripts.length) scan.detected = true;
  for (const file of transcripts) {
    const id = path.basename(file, ".jsonl");
    const session = makeSession("cursor", id, 0);
    const fallback = created.get(id) ?? sessions.get(id)?.startedAt ?? null;
    for (const row of readJsonlFile(file)) {
      const data = asRecord(row);
      if (data) ingest(session, data, fallback, options.year);
    }
    keepBest(sessions, session);
  }
}

// IDE, CLI and exported transcripts often describe the same conversation.
function keepBest(sessions: Map<string, SessionRecord>, session: SessionRecord) {
  if (!session.activity.length) return;
  const old = sessions.get(session.sessionKey);
  if (!old || tokenTotal(session.tokens) > tokenTotal(old.tokens) ||
      (!tokenTotal(old.tokens) && session.prompts > old.prompts)) {
    sessions.set(session.sessionKey, session);
  }
}

export const cursorAdapter: AgentAdapter = {
  id: "cursor",
  label: "Cursor",
  scan(options) {
    return safeScan("cursor", options, (scan) => {
      const sessions = new Map<string, SessionRecord>();
      scanIde(options, scan, sessions);
      const roots = new Set([options.env?.CURSOR_CONFIG_DIR || path.join(options.home, ".cursor")]);
      if (options.env?.XDG_CONFIG_HOME) roots.add(path.join(options.env.XDG_CONFIG_HOME, "cursor"));
      for (const root of roots) scanCli(root, options, scan, sessions);
      for (const session of sessions.values()) scan.sessions.push(session);
    });
  },
};
