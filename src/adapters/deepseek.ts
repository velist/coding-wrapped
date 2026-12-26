import path from "node:path";
import type { AgentAdapter } from "../types.js";
import { isDir, walkFiles } from "../util/fs.js";
import { asRecord, num, readMaybeZstdJsonl, str } from "../util/jsonl.js";
import { inYear, parseTime } from "../util/time.js";
import { addPrompt, addUsage, makeSession, safeScan, touch } from "./common.js";

// DSH retains prior generations during migrations. Each newer log includes the old events.
function latestLogs(root: string) {
  const logs = new Map<string, { file: string; version: number }>();
  const pattern = /^session(?:\.v(\d+))?\.jsonl(?:\.zstd?)?$/;
  for (const file of walkFiles(root, (_file, name) => pattern.test(name))) {
    const version = num(pattern.exec(path.basename(file))?.[1]);
    const dir = path.dirname(file);
    const previous = logs.get(dir);
    if (!previous || version > previous.version || (version === previous.version && file.endsWith(".zstd"))) {
      logs.set(dir, { file, version });
    }
  }
  return logs;
}

export const deepseekAdapter: AgentAdapter = {
  id: "deepseek",
  label: "DeepSeek Harness",
  scan(options) {
    return safeScan("deepseek", options, (scan) => {
      const dir = path.join(options.env?.DSH_HOME || path.join(options.home, ".dsh"), "sessions");
      if (!isDir(dir)) return;
      scan.detected = true;
      for (const [key, { file }] of latestLogs(dir)) {
        const session = makeSession("deepseek", key, 0);
        const seen = new Set<string>();
        for (const row of readMaybeZstdJsonl(file, scan.warnings)) {
          const rec = asRecord(row);
          const data = asRecord(rec?.data);
          if (!rec || !data) continue;
          const at = parseTime(rec.time ?? rec.timestamp);
          if (!at || !inYear(at, options.year)) continue;
          const message = asRecord(data.message);
          if (rec.type === "user/message") {
            addPrompt(session, message ?? data);
          } else if (rec.type === "assistant/message" || rec.type === "compaction/summary") {
            const usage = asRecord(data.usage);
            if (!usage) continue;
            const id = str(message?.id ?? data.compactionId);
            if (id && seen.has(id)) continue;
            if (id) seen.add(id);
            const actual = str(asRecord(message?.source)?.model) || str(usage.model) || str(data.model);
            addUsage(session, {
              input: num(usage.inputTokens),
              output: num(usage.outputTokens),
              cacheRead: num(usage.cacheReadTokens),
              cacheWrite: num(usage.cacheWriteTokens),
            }, actual);
            session.turns += 1;
          } else continue;
          touch(session, at);
        }
        if (session.activity.length) scan.sessions.push(session);
      }
    });
  },
};
