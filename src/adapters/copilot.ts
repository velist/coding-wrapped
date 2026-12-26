import path from "node:path";
import type { AgentAdapter, ScanOptions, SessionRecord } from "../types.js";
import { isDir, walkFiles } from "../util/fs.js";
import { asRecord, num, readJsonlFile, str } from "../util/jsonl.js";
import { countPhrases, extractUserText } from "../util/phrases.js";
import { inYear, parseTime } from "../util/time.js";
import { addUsage, makeSession, noteCoverage, safeScan, touch } from "./common.js";

function usageFrom(obj: Record<string, unknown> | null) {
  if (!obj) return null;
  const inputRaw = num(obj.inputTokens ?? obj.input_tokens);
  const cacheRead = num(obj.cacheReadTokens ?? obj.cache_read_tokens);
  const cacheWrite = num(obj.cacheWriteTokens ?? obj.cache_write_tokens);
  const output = num(obj.outputTokens ?? obj.output_tokens);
  const input = Math.max(0, inputRaw - cacheRead - cacheWrite);
  if (input + output + cacheRead + cacheWrite === 0 && !obj.model) return null;
  return { input, output, cacheRead, cacheWrite };
}

function ingestEvents(file: string, session: SessionRecord, options: ScanOptions, scan: ReturnType<typeof safeScan>) {
  const records: { key: string; at: number | null; model: string; usage: NonNullable<ReturnType<typeof usageFrom>> }[] = [];
  let sawRecord = false;
  const shutdowns: { at: number | null; model: string; usage: NonNullable<ReturnType<typeof usageFrom>> }[] = [];

  for (const row of readJsonlFile(file)) {
    const rec = asRecord(row);
    if (!rec) continue;
    const at = parseTime(rec.timestamp ?? rec.time);
    const type = str(rec.type);
    const data = asRecord(rec.data) ?? rec;
    if (type.includes("user") || str(data.role) === "user") {
      const text = extractUserText(data.content ?? data.message ?? data);
      if (text) {
        session.prompts += 1;
        const phrases = countPhrases(text);
        session.polite += phrases.polite;
        session.pushback += phrases.pushback;
      }
    }
    if (at && inYear(at, options.year)) {
      touch(session, at);
      noteCoverage(scan, at);
    }
    if (type === "session.usage_record" || str(data.type) === "session.usage_record") {
      const usageObj = asRecord(data.usage) ?? data;
      const usage = usageFrom(usageObj);
      if (!usage) continue;
      sawRecord = true;
      const accounting = asRecord(data.accounting);
      const key =
        str(accounting?.sourceSessionId) && num(accounting?.sequence)
          ? `${str(accounting?.sourceSessionId)}:${num(accounting?.sequence)}`
          : str(rec.id) || `${file}:${records.length}`;
      records.push({ key, at, model: str(usageObj.model) || str(data.model), usage });
    }
    if (type === "session.shutdown" || type === "session.usage_checkpoint") {
      const metrics = asRecord(data.modelMetrics) ?? asRecord(data.model_metrics);
      if (!metrics) continue;
      for (const [model, metric] of Object.entries(metrics)) {
        const usage = usageFrom(asRecord(asRecord(metric)?.usage) ?? asRecord(metric));
        if (usage) shutdowns.push({ at, model, usage });
      }
    }
  }

  const seen = new Set<string>();
  if (sawRecord) {
    for (const record of records) {
      if (seen.has(record.key)) continue;
      seen.add(record.key);
      if (record.at && !inYear(record.at, options.year)) continue;
      addUsage(session, record.usage, record.model);
      session.turns += 1;
    }
    return;
  }
  // Shutdown snapshots are cumulative; keep the max per model.
  const best = new Map<string, (typeof shutdowns)[number]>();
  for (const shot of shutdowns) {
    const prev = best.get(shot.model);
    const total = shot.usage.input + shot.usage.output + shot.usage.cacheRead + shot.usage.cacheWrite;
    const prevTotal = prev
      ? prev.usage.input + prev.usage.output + prev.usage.cacheRead + prev.usage.cacheWrite
      : -1;
    if (!prev || total >= prevTotal) best.set(shot.model, shot);
  }
  for (const shot of best.values()) {
    if (shot.at && !inYear(shot.at, options.year)) continue;
    addUsage(session, shot.usage, shot.model);
    session.turns += 1;
  }
}

export const copilotAdapter: AgentAdapter = {
  id: "copilot",
  label: "GitHub Copilot CLI",
  scan(options: ScanOptions) {
    return safeScan("copilot", options, (scan) => {
      const root = options.env?.COPILOT_HOME || path.join(options.home, ".copilot");
      const state = path.join(root, "session-state");
      const otel = path.join(root, "otel");
      if (!isDir(state) && !isDir(otel)) return;
      scan.detected = true;
      const sessionFiles = walkFiles(state, (_f, name) => name === "events.jsonl" || name.endsWith(".jsonl"), 4);
      const covered = new Set<string>();
      for (const file of sessionFiles) {
        const session = makeSession("copilot", path.basename(path.dirname(file)), 0);
        ingestEvents(file, session, options, scan);
        if (session.activity.length || session.turns) {
          scan.sessions.push(session);
          covered.add(session.sessionKey);
        }
      }
      const otelFiles = walkFiles(otel, (_f, name) => name.endsWith(".jsonl"), 6);
      for (const file of otelFiles) {
        const session = makeSession("copilot", `otel:${path.basename(file)}`, 0);
        for (const row of readJsonlFile(file)) {
          const rec = asRecord(row);
          if (!rec) continue;
          const at = parseTime(rec.timestamp ?? rec.time ?? rec.timeUnixNano);
          const attrs = asRecord(rec.attributes) ?? asRecord(asRecord(rec.resource)?.attributes) ?? rec;
          const usage = usageFrom(attrs) ?? usageFrom(rec);
          if (!usage) continue;
          if (at && !inYear(at, options.year)) continue;
          // Skip otel rows when session-state already produced usage for the year.
          if (scan.sessions.some((s) => s.turns > 0 && !s.sessionKey.startsWith("otel:"))) continue;
          addUsage(session, usage, str(attrs.model) || str(rec.model));
          session.turns += 1;
          if (at) {
            touch(session, at);
            noteCoverage(scan, at);
          }
        }
        if (session.turns) scan.sessions.push(session);
      }
    });
  },
};
