import path from "node:path";
import type { AgentAdapter, ScanOptions } from "../types.js";
import { isDir, walkFiles } from "../util/fs.js";
import { asRecord, num, readMaybeZstdJsonl, str } from "../util/jsonl.js";
import { inYear, parseTime } from "../util/time.js";
import { addPrompt, addUsage, makeSession, safeScan, touch } from "./common.js";

function lastUsage(last: Record<string, unknown> | null) {
  if (!last) return null;
  const inputRaw = num(last.input_tokens);
  const cached = num(last.cached_input_tokens);
  const cacheWrite = num(last.cache_write_input_tokens);
  // Reasoning is a subset of output_tokens in Codex rollouts.
  const output = num(last.output_tokens ?? last.reasoning_output_tokens);
  const input = Math.max(0, inputRaw - cached - cacheWrite);
  if (input + cached + cacheWrite + output === 0) return null;
  return { input, output, cacheRead: cached, cacheWrite };
}

export const codexAdapter: AgentAdapter = {
  id: "codex",
  label: "Codex CLI",
  scan(options: ScanOptions) {
    return safeScan("codex", options, (scan) => {
      const root = options.env?.CODEX_HOME || path.join(options.home, ".codex");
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
      const seen = new Set<string>();
      // Forked rollouts can replay their parent's completed responses.
      const responseIds = new Set<string>();
      for (const file of files) {
        const key = path.basename(file).replace(/\.zst$/, "");
        if (seen.has(key)) continue;
        const rows = readMaybeZstdJsonl(file, scan.warnings);
        const session = makeSession("codex", path.basename(file), 0, "native");
        let model = "";
        let previousTotal = 0;
        let pendingUsage = "";
        const userItems: unknown[] = [];
        for (const row of rows) {
          const rec = asRecord(row);
          if (!rec) continue;
          const at = parseTime(rec.timestamp);
          const payload = asRecord(rec.payload) ?? rec;
          const type = str(rec.type);
          if (type === "turn_context" || type === "session_meta") {
            model = str(payload.model) || str(asRecord(payload.info)?.model) || model;
            if (type === "session_meta") {
              session.sessionKey = str(payload.session_id) || str(payload.id) || session.sessionKey;
            }
          }
          if (payload.type === "thread_settings_applied") {
            model = str(asRecord(payload.settings)?.model) || model;
          }
          if (type === "token_usage_record" || (type === "event_msg" && payload.type === "token_usage_record")) {
            const counters = asRecord(payload.usage);
            const usage = lastUsage(counters);
            const id = str(payload.response_id);
            if (!usage) continue;
            // Even a duplicate response can be followed by a token_count projection.
            pendingUsage = JSON.stringify(usage);
            if (!at || !inYear(at, options.year) || (id && responseIds.has(id))) continue;
            if (id) responseIds.add(id);
            if (id) (session.requestIds ??= []).push(id);
            addUsage(session, usage, str(counters?.model) || str(payload.model) || model);
            session.turns += 1;
          } else if (type === "event_msg" && payload.type === "token_count") {
            const info = asRecord(payload.info);
            const usage = lastUsage(asRecord(info?.last_token_usage));
            const projection = pendingUsage;
            pendingUsage = "";
            if (!usage) continue;
            // Rate-limit refreshes replay the previous counters, even after a model switch.
            const cumulative = asRecord(info?.total_token_usage);
            const total = num(cumulative?.total_tokens) || num(cumulative?.input_tokens) + num(cumulative?.output_tokens);
            if (total > 0 && total === previousTotal) continue;
            previousTotal = total;
            if (projection && projection === JSON.stringify(usage)) continue;
            if (!at || !inYear(at, options.year)) continue;
            const actual = str(asRecord(info?.last_token_usage)?.model) || str(info?.model) || str(payload.model);
            addUsage(session, usage, actual || model);
            session.turns += 1;
          } else if (!at || !inYear(at, options.year)) {
            continue;
          } else if (type === "event_msg" && payload.type === "user_message") {
            addPrompt(session, payload.message ?? payload.text ?? payload);
          } else if (type === "response_item" && payload.role === "user") {
            userItems.push(payload.content ?? payload);
          } else {
            continue;
          }
          touch(session, at);
        }
        if (!session.prompts) {
          for (const content of userItems) addPrompt(session, content);
        }
        if (session.activity.length || session.turns) {
          scan.sessions.push(session);
          seen.add(key);
        }
      }
    });
  },
};
