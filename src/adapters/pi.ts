import path from "node:path";
import { AGENT_LABELS, type AdapterScan, type AgentAdapter, type SessionRecord } from "../types.js";
import { isDir, listDir, walkFiles } from "../util/fs.js";
import { asRecord, num, readJsonlFile, str } from "../util/jsonl.js";
import { inYear, parseTime } from "../util/time.js";
import { scanDatabase, tableExists } from "../util/sqlite.js";
import { addPrompt, addUsage, makeSession, messageUsage, safeScan, touch } from "./common.js";

function readTranscripts(dir: string, scan: AdapterScan, year: number, covered = new Set<string>()) {
  if (!isDir(dir)) return;
  scan.detected = true;
  const seen = new Set<string>();
  const sessions = new Map<string, SessionRecord>();
  for (const file of walkFiles(dir, (_f, name) => /\.jsonl(?:\.reset\..+)?$/.test(name), 4)) {
    let id = path.basename(file).split(".jsonl")[0];
    for (const row of readJsonlFile(file)) {
      const rec = asRecord(row);
      if (!rec) continue;
      if (rec.type === "session") {
        id = str(rec.id) || id;
        continue;
      }
      if (rec.type !== "message" || covered.has(id)) continue;
      const msg = asRecord(rec.message);
      if (!msg || (msg.role !== "user" && msg.role !== "assistant")) continue;
      const at = parseTime(rec.timestamp ?? msg.timestamp);
      if (!at || !inYear(at, year)) continue;
      const messageId = str(rec.id ?? msg.id);
      if (messageId) {
        const key = id + ":" + messageId;
        if (seen.has(key)) continue;
        seen.add(key);
      }
      const session = sessions.get(id) ?? makeSession(scan.id, id, at);
      sessions.set(id, session);
      if (msg.role === "user") {
        addPrompt(session, msg.content);
      } else {
        const usage = messageUsage(msg.usage);
        if (usage) addUsage(session, usage, str(msg.model));
        session.turns += 1;
      }
      touch(session, at);
    }
  }
  for (const session of sessions.values()) scan.sessions.push(session);
}

function readOpenClawDb(dir: string, scan: AdapterScan, year: number) {
  const sessions = new Map<string, SessionRecord>();
  scanDatabase(path.join(dir, "agent", "openclaw-agent.sqlite"), scan, (db) => {
    if (!tableExists(db, "session_usage_models") || !tableExists(db, "session_usage_sources")) return;
    const rows = db.prepare(
      "SELECT s.session_id, m.quarter_time, m.model, m.calls, m.input, m.output, m.cache_read, m.cache_write " +
      "FROM session_usage_models m JOIN session_usage_sources s USING (source_id) " +
      "WHERE s.session_id IS NOT NULL AND m.quarter_time >= ? AND m.quarter_time < ?"
    );
    for (const row of rows.iterate(new Date(year, 0).getTime(), new Date(year + 1, 0).getTime())) {
      const id = str(row.session_id);
      const at = num(row.quarter_time);
      const session = sessions.get(id) ?? makeSession(scan.id, id, at);
      sessions.set(id, session);
      touch(session, at);
      session.turns += num(row.calls);
      addUsage(session, {
        input: num(row.input), output: num(row.output),
        cacheRead: num(row.cache_read), cacheWrite: num(row.cache_write),
      }, str(row.model));
    }
    if (!sessions.size || !tableExists(db, "session_usage_quarters")) return;
    const prompts = db.prepare(
      "SELECT s.session_id, q.quarter_time, q.messages_user FROM session_usage_quarters q " +
      "JOIN session_usage_sources s USING (source_id) WHERE q.messages_user > 0"
    );
    for (const row of prompts.iterate()) {
      const session = sessions.get(str(row.session_id));
      if (session && inYear(num(row.quarter_time), year)) session.prompts += num(row.messages_user);
    }
  });
  for (const session of sessions.values()) scan.sessions.push(session);
  return new Set(sessions.keys());
}

export const piAdapter: AgentAdapter = {
  id: "pi",
  label: AGENT_LABELS.pi,
  scan(options) {
    return safeScan("pi", options, (scan) => {
      const root = options.env?.PI_CODING_AGENT_DIR || path.join(options.home, ".pi", "agent");
      readTranscripts(options.env?.PI_CODING_AGENT_SESSION_DIR || path.join(root, "sessions"), scan, options.year);
    });
  },
};

export const openclawAdapter: AgentAdapter = {
  id: "openclaw",
  label: AGENT_LABELS.openclaw,
  scan(options) {
    return safeScan("openclaw", options, (scan) => {
      const root = options.env?.OPENCLAW_STATE_DIR || path.join(options.home, ".openclaw");
      const agents = path.join(root, "agents");
      for (const agent of listDir(agents)) {
        const dir = path.join(agents, agent);
        const covered = readOpenClawDb(dir, scan, options.year);
        readTranscripts(path.join(dir, "sessions"), scan, options.year, covered);
      }
    });
  },
};
