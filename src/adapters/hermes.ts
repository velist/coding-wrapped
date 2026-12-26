import path from "node:path";
import type { AgentAdapter, SessionRecord } from "../types.js";
import { listDir } from "../util/fs.js";
import { num, str } from "../util/jsonl.js";
import { scanDatabase, tableExists, type ReadonlyDb } from "../util/sqlite.js";
import { inYear, parseTime } from "../util/time.js";
import { addUsage, makeSession, safeScan, touch } from "./common.js";

// Older databases lack the cache, call and per-model fields. Never select transcript bodies.
function usageRows(db: ReadonlyDb, table: "sessions" | "session_model_usage") {
  const columns = new Set(Array.from(db.prepare("PRAGMA table_info(" + table + ")").iterate(), (row) => row.name));
  const fields = ["model", "input_tokens", "output_tokens", "cache_read_tokens", "cache_write_tokens", "api_call_count"];
  const keys = table === "sessions" ? ["id", "started_at", "ended_at"] : ["session_id", "first_seen", "last_seen"];
  const names = [...keys, ...fields].filter((name) => columns.has(name));
  return db.prepare("SELECT " + names.join(", ") + " FROM " + table).iterate();
}

function tokens(row: Record<string, unknown>) {
  return {
    input: num(row.input_tokens), output: num(row.output_tokens),
    cacheRead: num(row.cache_read_tokens), cacheWrite: num(row.cache_write_tokens),
  };
}

export const hermesAdapter: AgentAdapter = {
  id: "hermes",
  label: "Hermes Agent",
  scan(options) {
    return safeScan("hermes", options, (scan) => {
      const dir = options.env?.HERMES_HOME || path.join(options.home, ".hermes");
      const profiles = path.join(dir, "profiles");
      const roots = [dir, ...listDir(profiles).map((name) => path.join(profiles, name))];
      for (const root of roots) {
        scanDatabase(path.join(root, "state.db"), scan, (db) => {
          if (!tableExists(db, "sessions")) return;
          const sessions = new Map<string, SessionRecord>();
          const aggregates = new Map<string, Record<string, unknown>>();
          for (const row of usageRows(db, "sessions")) {
            const start = parseTime(row.started_at);
            const end = parseTime(row.ended_at);
            const id = str(row.id);
            if (!id || !start) continue;
            aggregates.set(id, row);
            const session = makeSession("hermes", id, 0);
            if (inYear(start, options.year)) touch(session, start);
            if (end && inYear(end, options.year)) touch(session, end);
            sessions.set(id, session);
          }
          if (tableExists(db, "session_model_usage")) {
            for (const row of usageRows(db, "session_model_usage")) {
              const id = str(row.session_id);
              const session = sessions.get(id);
              const start = parseTime(row.first_seen ?? aggregates.get(id)?.started_at);
              const end = parseTime(row.last_seen ?? aggregates.get(id)?.ended_at) ?? start;
              if (!session || !start || !end || !inYear(start, options.year) || !inYear(end, options.year)) continue;
              touch(session, start);
              touch(session, end);
              addUsage(session, tokens(row), str(row.model));
              session.turns += num(row.api_call_count);
            }
          }
          if (tableExists(db, "messages")) {
            for (const row of db.prepare("SELECT session_id, timestamp FROM messages WHERE role = 'user'").iterate()) {
              const session = sessions.get(str(row.session_id));
              const at = parseTime(row.timestamp);
              if (!session || !at || !inYear(at, options.year)) continue;
              session.prompts += 1;
              touch(session, at);
            }
          }
          for (const [id, row] of aggregates) {
            const session = sessions.get(id)!;
            if (!session.activity.length) continue;
            const start = parseTime(row.started_at)!;
            const end = parseTime(row.ended_at) ?? start;
            if (inYear(start, options.year) && inYear(end, options.year)) {
              // Fill gaps in a partial migration without adding the same usage twice.
              const total = tokens(row);
              const known = session.tokens;
              addUsage(session, {
                input: total.input - known.input, output: total.output - known.output,
                cacheRead: total.cacheRead - known.cacheRead, cacheWrite: total.cacheWrite - known.cacheWrite,
              }, session.modelUsage ? "" : str(row.model));
              session.turns = Math.max(session.turns, num(row.api_call_count));
            } else {
              scan.warnings.push("cross-year-aggregate");
            }
            scan.sessions.push(session);
          }
        });
      }
    });
  },
};
