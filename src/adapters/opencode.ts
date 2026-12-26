import path from "node:path";
import type { AgentAdapter, ScanOptions, SessionRecord } from "../types.js";
import { isDir, isFile, readText, walkFiles } from "../util/fs.js";
import { asRecord, num, str } from "../util/jsonl.js";
import { countPhrases, extractUserText } from "../util/phrases.js";
import { openReadonlySqlite, tableExists } from "../util/sqlite.js";
import { inYear, parseTime } from "../util/time.js";
import { addUsage, makeSession, noteCoverage, safeScan, touch } from "./common.js";

function isClaudeProxy(model: string, provider: string): boolean {
  const blob = `${model} ${provider}`.toLowerCase();
  return blob.includes("claude") || blob.includes("anthropic");
}

function tokensFrom(data: Record<string, unknown>) {
  const tokens = asRecord(data.tokens);
  if (!tokens) return null;
  const cache = asRecord(tokens.cache);
  return {
    input: num(tokens.input),
    output: num(tokens.output) + num(tokens.reasoning),
    cacheRead: num(cache?.read),
    cacheWrite: num(cache?.write),
  };
}

function ingestMessage(
  session: SessionRecord,
  data: Record<string, unknown>,
  at: number | null,
  options: ScanOptions,
  scan: ReturnType<typeof safeScan>,
) {
  const role = str(data.role);
  if (at && inYear(at, options.year)) {
    touch(session, at);
    noteCoverage(scan, at);
  }
  if (role === "user") {
    session.prompts += 1;
    return;
  }
  if (role !== "assistant") return;
  const model = str(data.modelID) || str(asRecord(data.model)?.id);
  const provider = str(data.providerID);
  if (options.claudeCounted && isClaudeProxy(model, provider)) return;
  const usage = tokensFrom(data);
  if (usage && (!at || inYear(at, options.year))) {
    addUsage(session, usage, model);
    session.turns += 1;
  }
}

export const opencodeAdapter: AgentAdapter = {
  id: "opencode",
  label: "OpenCode",
  scan(options: ScanOptions) {
    return safeScan("opencode", options, (scan) => {
      const dataHome =
        options.env?.XDG_DATA_HOME || path.join(options.home, ".local", "share");
      const root = path.join(dataHome, "opencode");
      const dbPath = path.join(root, "opencode.db");
      const storage = path.join(root, "storage");
      if (!isFile(dbPath) && !isDir(storage)) return;
      scan.detected = true;

      const sessions = new Map<string, SessionRecord>();
      const ensure = (id: string, at: number) => {
        let session = sessions.get(id);
        if (!session) {
          session = makeSession("opencode", id, at);
          sessions.set(id, session);
        }
        return session;
      };

      if (isFile(dbPath)) {
        const db = openReadonlySqlite(dbPath);
        if (!db) {
          scan.warnings.push("opencode-db-unreadable");
        } else {
          try {
            if (tableExists(db, "session")) {
              const rows = db.prepare("SELECT id, time_created FROM session").all() as {
                id: string;
                time_created: number;
              }[];
              for (const row of rows) {
                const at = parseTime(row.time_created) ?? 0;
                ensure(String(row.id), at);
              }
            }
            if (tableExists(db, "message")) {
              const rows = db
                .prepare("SELECT id, session_id, time_created, data FROM message")
                .all() as { id: string; session_id: string; time_created: number; data: unknown }[];
              for (const row of rows) {
                let data: Record<string, unknown> | null = null;
                if (typeof row.data === "string") {
                  try {
                    data = asRecord(JSON.parse(row.data));
                  } catch {
                    data = null;
                  }
                } else {
                  data = asRecord(row.data);
                }
                if (!data) continue;
                const at = parseTime(row.time_created) ?? parseTime(asRecord(data.time)?.created);
                const session = ensure(String(row.session_id), at ?? 0);
                ingestMessage(session, data, at, options, scan);
              }
            }
            if (tableExists(db, "part")) {
              const rows = db
                .prepare("SELECT session_id, data FROM part")
                .all() as { session_id: string; data: unknown }[];
              for (const row of rows) {
                let data: Record<string, unknown> | null = null;
                if (typeof row.data === "string") {
                  try {
                    data = asRecord(JSON.parse(row.data));
                  } catch {
                    data = null;
                  }
                } else data = asRecord(row.data);
                if (!data || str(data.type) !== "text") continue;
                const session = sessions.get(String(row.session_id));
                if (!session) continue;
                const phrases = countPhrases(extractUserText(data.text));
                // Parts include assistant text too; only count short user-like bursts later via prompts.
                if (str(data.role) === "user" || data.role == null) {
                  session.polite += phrases.polite;
                  session.pushback += phrases.pushback;
                }
              }
            }
          } finally {
            db.close();
          }
        }
      } else if (isDir(storage)) {
        const messageFiles = walkFiles(storage, (_f, name) => name.endsWith(".json"), 6);
        for (const file of messageFiles) {
          const raw = readText(file);
          if (!raw) continue;
          let parsed: unknown;
          try {
            parsed = JSON.parse(raw);
          } catch {
            continue;
          }
          const data = asRecord(parsed);
          if (!data) continue;
          const sessionId = str(data.sessionID) || str(data.sessionId) || path.basename(path.dirname(file));
          const at = parseTime(asRecord(data.time)?.created) ?? parseTime(data.time);
          const session = ensure(sessionId, at ?? 0);
          ingestMessage(session, data, at, options, scan);
          if (str(data.role) === "user") {
            const phrases = countPhrases(extractUserText(data));
            session.polite += phrases.polite;
            session.pushback += phrases.pushback;
          }
        }
      }

      for (const session of sessions.values()) {
        if (session.activity.length || session.turns || session.prompts) scan.sessions.push(session);
      }
    });
  },
};
