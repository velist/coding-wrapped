import path from "node:path";
import type { AgentAdapter, ScanOptions, SessionRecord, TokenBucket } from "../types.js";
import { isDir, walkFiles } from "../util/fs.js";
import { asRecord, num, readJsonlFile, str } from "../util/jsonl.js";
import { inYear, parseTime, tokenTotal } from "../util/time.js";
import { addPrompt, addUsage, makeSession, safeScan, touch } from "./common.js";

function usageFrom(obj: Record<string, unknown> | null) {
  if (!obj) return null;
  const inputRaw = num(obj.inputTokens ?? obj.input_tokens ?? obj["gen_ai.usage.input_tokens"]);
  const cacheRead = num(obj.cacheReadTokens ?? obj.cache_read_tokens ?? obj["gen_ai.usage.cache_read.input_tokens"]);
  const cacheWrite = num(obj.cacheWriteTokens ?? obj.cache_write_tokens ?? obj["gen_ai.usage.cache_creation.input_tokens"]);
  const output = num(obj.outputTokens ?? obj.output_tokens ?? obj["gen_ai.usage.output_tokens"]);
  const input = Math.max(0, inputRaw - cacheRead - cacheWrite);
  if (input + output + cacheRead + cacheWrite === 0) return null;
  return { input, output, cacheRead, cacheWrite };
}

function ingestEvents(file: string, session: SessionRecord, options: ScanOptions) {
  const seen = new Set<string>();
  const snapshots = new Map<string, TokenBucket>();

  for (const row of readJsonlFile(file)) {
    const rec = asRecord(row);
    if (!rec) continue;
    const at = parseTime(rec.timestamp ?? rec.time);
    if (!at || !inYear(at, options.year)) continue;
    const type = str(rec.type);
    const data = asRecord(rec.data) ?? rec;
    if (["user", "user.message", "user_message"].includes(type) || data.role === "user") {
      addPrompt(session, data.content ?? data.message ?? data);
      touch(session, at);
    }
    if (type === "session.usage_record" || str(data.type) === "session.usage_record") {
      const usageObj = asRecord(data.usage) ?? data;
      const usage = usageFrom(usageObj);
      if (!usage) continue;
      const accounting = asRecord(data.accounting);
      const key =
        str(accounting?.sourceSessionId) && accounting?.sequence != null
          ? `${str(accounting?.sourceSessionId)}:${num(accounting?.sequence)}`
          : str(rec.id);
      if (key && seen.has(key)) continue;
      if (key) seen.add(key);
      addUsage(session, usage, str(usageObj.model) || str(data.model));
      session.turns += 1;
      touch(session, at);
    }
    if (type === "session.shutdown" || type === "session.usage_checkpoint") {
      const metrics = asRecord(data.modelMetrics) ?? asRecord(data.model_metrics);
      if (!metrics) continue;
      for (const [model, metric] of Object.entries(metrics)) {
        const usage = usageFrom(asRecord(asRecord(metric)?.usage) ?? asRecord(metric));
        if (!usage) continue;
        const previous = snapshots.get(model);
        if (!previous || tokenTotal(usage) > tokenTotal(previous)) snapshots.set(model, usage);
        touch(session, at);
      }
    }
  }

  // Shutdown snapshots are cumulative, only use them in the absence of request records.
  if (session.turns) return;
  for (const [model, usage] of snapshots) {
    addUsage(session, usage, model);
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
      const sessions = new Map<string, SessionRecord>();
      const covered = new Set<string>();
      for (const file of sessionFiles) {
        const id = path.basename(file) === "events.jsonl" ? path.basename(path.dirname(file)) : path.parse(file).name;
        const session = makeSession("copilot", id, 0);
        ingestEvents(file, session, options);
        if (session.activity.length || session.turns) {
          sessions.set(id, session);
          if (session.turns) covered.add(id);
        }
      }
      const otelFiles = walkFiles(otel, (_f, name) => name.endsWith(".jsonl"), 6);
      for (const file of otelFiles) {
        for (const row of readJsonlFile(file)) {
          const rec = asRecord(row);
          if (!rec) continue;
          const at = parseTime(rec.timestamp ?? rec.time ?? rec.timeUnixNano ?? rec.startTimeUnixNano);
          if (!at || !inYear(at, options.year)) continue;
          const attrs = asRecord(rec.attributes) ?? asRecord(asRecord(rec.resource)?.attributes) ?? rec;
          const usage = usageFrom(attrs) ?? usageFrom(rec);
          if (!usage) continue;
          const source = str(attrs["gen_ai.conversation.id"] ?? attrs["session.id"] ?? attrs.sessionId ?? rec.sessionId);
          if (source ? covered.has(source) : covered.size > 0) continue;
          const key = source || "otel:" + path.basename(file);
          const session = sessions.get(key) ?? makeSession("copilot", key, at);
          sessions.set(key, session);
          const model = str(attrs["gen_ai.response.model"]) || str(attrs.model) || str(rec.model) || str(attrs["gen_ai.request.model"]);
          addUsage(session, usage, model);
          session.turns += 1;
          touch(session, at);
        }
      }
      for (const session of sessions.values()) scan.sessions.push(session);
    });
  },
};
