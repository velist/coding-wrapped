import path from "node:path";
import type { AdapterScan, AgentAdapter, ScanOptions, SessionRecord } from "../types.js";
import { isDir, readText, walkFiles } from "../util/fs.js";
import { asRecord, num, parseRecord, str } from "../util/jsonl.js";
import { countPhrases } from "../util/phrases.js";
import { scanDatabase, tableExists } from "../util/sqlite.js";
import { inYear, parseTime } from "../util/time.js";
import { addPrompt, addUsage, makeSession, messageUsage, safeScan, touch } from "./common.js";
import { scanExtension } from "./cline-family.js";

function scanOpenCodeStore(scan: AdapterScan, options: ScanOptions, name: "opencode" | "kilo") {
  const root = path.join(options.env?.XDG_DATA_HOME || path.join(options.home, ".local", "share"), name);
  const storage = path.join(root, "storage");
  const override = name === "kilo" ? options.env?.KILO_DB : options.env?.OPENCODE_DB;
  const file = override || path.join(root, name + ".db");
  const sessions = new Map<string, SessionRecord>();
  const seen = new Set<string>();
  const userIds = new Set<string>();

  function ingest(
    sessionId: string,
    messageId: string,
    data: Record<string, unknown>,
    time?: unknown,
    type?: unknown,
  ) {
    const role = str(type) || str(data.role);
    if (!sessionId || !["user", "assistant", "compaction"].includes(role)) return;
    const at = parseTime(asRecord(data.time)?.created ?? data.time) ?? parseTime(time ?? data.timestamp);
    if (!at || !inYear(at, options.year)) return;
    const key = sessionId + ":" + messageId;
    if (seen.has(key)) return;
    seen.add(key);

    const session = sessions.get(sessionId) ?? makeSession(scan.id, sessionId, at);
    sessions.set(sessionId, session);
    touch(session, at);
    if (role === "user") {
      addPrompt(session, data);
      userIds.add(key);
      return;
    }

    const tokens = asRecord(data.tokens);
    const cache = asRecord(tokens?.cache);
    const usage = tokens ? {
      input: num(tokens.input),
      output: num(tokens.output) + num(tokens.reasoning),
      cacheRead: num(cache?.read),
      cacheWrite: num(cache?.write),
    } : messageUsage(data.usage);
    const model = str(data.modelID) || str(asRecord(data.model)?.id) || str(data.model);
    if (usage) addUsage(session, usage, model);
    session.turns += 1;
  }

  // Different generations can coexist after migration. Only a matching message is a duplicate.
  scanDatabase(file, scan, (db) => {
    for (const table of ["session_message", "message"]) {
      if (!tableExists(db, table)) continue;
      const type = table === "session_message" ? "type" : "NULL AS type";
      const rows = db.prepare("SELECT id, session_id, time_created, data, " + type + " FROM " + table);
      for (const row of rows.iterate()) {
        const data = parseRecord(row.data);
        if (data) ingest(str(row.session_id), str(row.id), data, row.time_created, row.type);
      }
    }
    if (!userIds.size || !tableExists(db, "part")) return;
    const parts = db.prepare("SELECT session_id, message_id, data FROM part");
    for (const row of parts.iterate()) {
      const id = str(row.session_id);
      if (!userIds.has(id + ":" + str(row.message_id))) continue;
      const part = parseRecord(row.data);
      const session = sessions.get(id);
      if (part?.type !== "text" || !session) continue;
      const counts = countPhrases(str(part.text));
      session.polite += counts.polite;
      session.pushback += counts.pushback;
    }
  });

  if (isDir(storage)) {
    scan.detected = true;
    const messages = path.join(storage, "message");
    for (const file of walkFiles(isDir(messages) ? messages : storage, (_f, n) => n.endsWith(".json"), 6)) {
      const data = parseRecord(readText(file));
      if (!data) continue;
      const id = str(data.sessionID ?? data.sessionId) || path.basename(path.dirname(file));
      ingest(id, str(data.id) || path.basename(file, ".json"), data);
    }
  }
  for (const session of sessions.values()) scan.sessions.push(session);
}

export const opencodeAdapter: AgentAdapter = {
  id: "opencode",
  label: "OpenCode",
  scan(options) {
    return safeScan("opencode", options, (scan) => scanOpenCodeStore(scan, options, "opencode"));
  },
};

export const kiloAdapter: AgentAdapter = {
  id: "kilo",
  label: "Kilo Code",
  scan(options) {
    return safeScan("kilo", options, (scan) => {
      scanOpenCodeStore(scan, options, "kilo");
      scanExtension(scan, "kilocode.kilo-code", true, options);
    });
  },
};
