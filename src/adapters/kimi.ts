import path from "node:path";
import type { AgentAdapter, ScanOptions } from "../types.js";
import { isDir, walkFiles } from "../util/fs.js";
import { asRecord, num, readJsonlFile, str } from "../util/jsonl.js";
import { countPhrases, extractUserText } from "../util/phrases.js";
import { inYear, parseTime } from "../util/time.js";
import { addUsage, makeSession, noteCoverage, safeScan, touch } from "./common.js";

function ingestWire(file: string, options: ScanOptions, scan: ReturnType<typeof safeScan>) {
  const session = makeSession("kimi", file, 0);
  for (const row of readJsonlFile(file)) {
    const rec = asRecord(row);
    if (!rec) continue;
    const at = parseTime(rec.time ?? rec.timestamp ?? rec.created_at);
    const type = str(rec.type);
    if (type === "turn.prompt" || type === "StatusUpdate") {
      const origin = asRecord(rec.origin);
      if (!origin || str(origin.kind) === "user" || type === "StatusUpdate") {
        const text = extractUserText(rec.input ?? rec.payload ?? rec);
        if (text) {
          session.prompts += 1;
          const phrases = countPhrases(text);
          session.polite += phrases.polite;
          session.pushback += phrases.pushback;
        }
      }
    }
    if (type === "usage.record") {
      const scope = str(rec.usageScope);
      if (scope && scope !== "turn") continue;
      const usage = asRecord(rec.usage);
      if (!usage) continue;
      if (at && !inYear(at, options.year)) continue;
      addUsage(
        session,
        {
          input: num(usage.inputOther),
          output: num(usage.output),
          cacheRead: num(usage.inputCacheRead),
          cacheWrite: num(usage.inputCacheCreation),
        },
        str(rec.model).replace(/^kimi-code\//, ""),
      );
      session.turns += 1;
    }
    // Legacy Kimi CLI StatusUpdate token_usage
    const payload = asRecord(rec.payload);
    const tokenUsage = asRecord(payload?.token_usage) ?? asRecord(rec.token_usage);
    if (tokenUsage && type !== "usage.record") {
      if (!at || inYear(at, options.year)) {
        addUsage(session, {
          input: num(tokenUsage.input_tokens ?? tokenUsage.prompt_tokens),
          output: num(tokenUsage.output_tokens ?? tokenUsage.completion_tokens),
          cacheRead: num(tokenUsage.cache_read ?? tokenUsage.cached_tokens),
          cacheWrite: 0,
        });
        session.turns += 1;
      }
    }
    if (at && inYear(at, options.year)) {
      touch(session, at);
      noteCoverage(scan, at);
    }
  }
  if (session.activity.length || session.turns) scan.sessions.push(session);
}

export const kimiAdapter: AgentAdapter = {
  id: "kimi",
  label: "Kimi Code",
  scan(options: ScanOptions) {
    return safeScan("kimi", options, (scan) => {
      const roots = [
        path.join(options.home, ".kimi-code", "sessions"),
        path.join(options.home, ".kimi", "sessions"),
      ];
      if (!roots.some(isDir)) return;
      scan.detected = true;
      for (const root of roots) {
        const files = walkFiles(root, (_f, name) => name === "wire.jsonl" || name.endsWith(".jsonl"), 8);
        for (const file of files) ingestWire(file, options, scan);
      }
    });
  },
};
