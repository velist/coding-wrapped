import path from "node:path";
import type { AgentAdapter, ScanOptions } from "../types.js";
import { isDir, walkFiles } from "../util/fs.js";
import { asRecord, num, readJsonlFile, str } from "../util/jsonl.js";
import { countPhrases, extractUserText } from "../util/phrases.js";
import { inYear, parseTime } from "../util/time.js";
import { addUsage, makeSession, noteCoverage, safeScan, touch } from "./common.js";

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
          const type = str(rec.type);
          if (type === "user") {
            session.prompts += 1;
            const phrases = countPhrases(extractUserText(rec.message ?? rec));
            session.polite += phrases.polite;
            session.pushback += phrases.pushback;
          }
          if (at && inYear(at, options.year)) {
            touch(session, at);
            noteCoverage(scan, at);
          }
          if (type !== "assistant") continue;
          const uuid = str(rec.uuid);
          if (uuid) {
            if (seen.has(uuid)) continue;
            seen.add(uuid);
          }
          const usage = asRecord(rec.usageMetadata);
          if (!usage) continue;
          if (at && !inYear(at, options.year)) continue;
          const cached = num(usage.cachedContentTokenCount);
          const prompt = num(usage.promptTokenCount);
          addUsage(
            session,
            {
              input: Math.max(0, prompt - cached),
              output: num(usage.candidatesTokenCount) + num(usage.thoughtsTokenCount),
              cacheRead: cached,
              cacheWrite: 0,
            },
            str(rec.model),
          );
          session.turns += 1;
        }
        if (session.activity.length || session.turns) scan.sessions.push(session);
      }
    });
  },
};
