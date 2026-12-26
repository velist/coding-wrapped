import path from "node:path";
import type { AgentAdapter, ScanOptions } from "../types.js";
import { isDir, walkFiles } from "../util/fs.js";
import { asRecord, num, readJsonlFile, str } from "../util/jsonl.js";
import { inYear, parseTime } from "../util/time.js";
import { addPrompt, addUsage, makeSession, messageUsage, safeScan, touch } from "./common.js";

export const qwenAdapter: AgentAdapter = {
  id: "qwen",
  label: "Qwen Code",
  scan(options: ScanOptions) {
    return safeScan("qwen", options, (scan) => {
      const root = options.env?.QWEN_HOME || path.join(options.home, ".qwen");
      if (!isDir(root)) return;
      scan.detected = true;
      const files = walkFiles(
        root,
        (full, name) =>
          name.endsWith(".jsonl") &&
          (full.includes(`${path.sep}chats${path.sep}`) || full.includes(`${path.sep}projects${path.sep}`)),
        7,
      );
      for (const file of files) {
        const session = makeSession("qwen", path.basename(file, ".jsonl"), 0);
        const seen = new Set<string>();
        for (const row of readJsonlFile(file)) {
          const rec = asRecord(row);
          if (!rec) continue;
          const at = parseTime(rec.timestamp);
          if (!at || !inYear(at, options.year)) continue;
          const message = asRecord(rec.message);
          const type = str(rec.type);
          if (type !== "user" && type !== "assistant") continue;
          if (type === "user") {
            addPrompt(session, rec.message ?? rec);
            touch(session, at);
            continue;
          }
          const usage = asRecord(rec.usageMetadata ?? message?.usageMetadata);
          const other = messageUsage(rec.usage ?? message?.usage);
          if (!usage && !other) continue;
          const uuid = str(rec.uuid);
          if (uuid) {
            if (seen.has(uuid)) continue;
            seen.add(uuid);
          }
          touch(session, at);
          const cached = num(usage?.cachedContentTokenCount);
          const prompt = num(usage?.promptTokenCount);
          addUsage(
            session,
            other ?? {
              input: Math.max(0, prompt - cached),
              output: num(usage?.candidatesTokenCount) + num(usage?.thoughtsTokenCount),
              cacheRead: cached,
              cacheWrite: 0,
            },
            str(usage?.model) || str(message?.model) || str(rec.model),
          );
          session.turns += 1;
        }
        if (session.activity.length || session.turns) scan.sessions.push(session);
      }
    });
  },
};
