import path from "node:path";
import type { AgentAdapter, ScanOptions } from "../types.js";
import { isDir, walkFiles } from "../util/fs.js";
import { asRecord, num, readMaybeZstdJsonl, str } from "../util/jsonl.js";
import { countPhrases, extractUserText } from "../util/phrases.js";
import { inYear, parseTime } from "../util/time.js";
import { addUsage, makeSession, noteCoverage, safeScan, touch } from "./common.js";

function lastUsage(info: Record<string, unknown> | null) {
  const last = asRecord(info?.last_token_usage);
  if (!last) return null;
  const inputRaw = num(last.input_tokens);
  const cached = num(last.cached_input_tokens);
  const cacheWrite = num(last.cache_write_input_tokens);
  const output = num(last.output_tokens) + num(last.reasoning_output_tokens);
  const input = Math.max(0, inputRaw - cached);
  if (input + cached + cacheWrite + output === 0) return null;
  return { input, output, cacheRead: cached, cacheWrite };
}

export const codexAdapter: AgentAdapter = {
  id: "codex",
  label: "Codex CLI",
  scan(options: ScanOptions) {
    return safeScan("codex", options, (scan) => {
      const root = path.join(options.home, ".codex");
      const dirs = [path.join(root, "sessions"), path.join(root, "archived_sessions")];
      if (!dirs.some(isDir)) return;
      scan.detected = true;
      const files = dirs.flatMap((dir) =>
        walkFiles(
          dir,
          (_full, name) => name.endsWith(".jsonl") || name.endsWith(".jsonl.zst"),
          6,
        ),
      );
      for (const file of files) {
        const rows = readMaybeZstdJsonl(file);
        const session = makeSession("codex", path.basename(file), 0);
        let model = "";
        for (const row of rows) {
          const rec = asRecord(row);
          if (!rec) continue;
          const at = parseTime(rec.timestamp);
          const payload = asRecord(rec.payload) ?? rec;
          const type = str(rec.type);
          if (type === "turn_context") {
            model = str(payload.model) || model;
          }
          if (type === "session_meta") {
            model = str(payload.model) || model;
          }
          if (type === "event_msg" && str(payload.type) === "user_message") {
            const text = extractUserText(payload.message ?? payload.text ?? payload);
            const phrases = countPhrases(text);
            session.prompts += 1;
            session.polite += phrases.polite;
            session.pushback += phrases.pushback;
          }
          if (type === "response_item" && str(payload.role) === "user") {
            const text = extractUserText(payload.content ?? payload);
            const phrases = countPhrases(text);
            session.prompts += 1;
            session.polite += phrases.polite;
            session.pushback += phrases.pushback;
          }
          if (type === "event_msg" && str(payload.type) === "token_count") {
            const usage = lastUsage(asRecord(payload.info));
            if (usage && (!at || inYear(at, options.year))) {
              addUsage(session, usage, model);
              session.turns += 1;
              if (at) {
                touch(session, at);
                noteCoverage(scan, at);
              }
            }
            continue;
          }
          if (at && inYear(at, options.year)) touch(session, at);
        }
        if (session.activity.length || session.turns) {
          if (model) session.model = model;
          scan.sessions.push(session);
        }
      }
    });
  },
};
