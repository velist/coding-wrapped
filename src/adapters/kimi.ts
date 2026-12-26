import path from "node:path";
import type { AgentAdapter, ScanOptions, SessionRecord, TokenBucket } from "../types.js";
import { isDir, walkFiles } from "../util/fs.js";
import { asRecord, num, readJsonlFile, str } from "../util/jsonl.js";
import { appDataRoot } from "../util/paths.js";
import { inYear, parseTime, tokenTotal } from "../util/time.js";
import { addPrompt, addUsage, makeSession, messageUsage, safeScan, touch } from "./common.js";

function kimiUsage(usage: Record<string, unknown>): TokenBucket {
  if (usage.prompt_tokens != null || usage.input_tokens_details != null) return messageUsage(usage)!;
  const cacheRead = num(usage.inputCacheRead ?? usage.input_cache_read ?? usage.cache_read ?? usage.cached_tokens);
  return {
    input: num(usage.inputOther ?? usage.input_other ?? usage.input_tokens),
    output: num(usage.output ?? usage.output_tokens ?? usage.completion_tokens),
    cacheRead,
    cacheWrite: num(usage.inputCacheCreation ?? usage.input_cache_creation ?? usage.cache_creation),
  };
}

interface StepUsage {
  id: string;
  model: string;
  tokens: TokenBucket;
  at: number;
  direct: boolean;
}

function ingestWire(file: string, session: SessionRecord, year: number) {
  const dir = path.dirname(file);
  const agent = path.basename(path.dirname(dir)) === "agents" ? path.basename(dir) : "";
  const seen = new Set<string>();
  let requestModel = "";
  let pending: StepUsage | null = null;

  function record(id: string, model: string, tokens: TokenBucket, at: number) {
    if (id && seen.has(id)) return;
    if (id) seen.add(id);
    addUsage(session, tokens, model.replace(/^kimi-code\//, ""));
    session.turns += 1;
    touch(session, at);
  }

  // Wire versions can project a call into an assistant message, step.end and
  // usage.record in either order. Keep the direct counters and the best model.
  function finishStep() {
    if (pending) record(pending.id, pending.model || requestModel, pending.tokens, pending.at);
    pending = null;
    requestModel = "";
  }

  for (const row of readJsonlFile(file)) {
    const rec = asRecord(row);
    if (!rec || (agent && rec.agentId && rec.agentId !== agent)) continue;
    // Python Kimi CLI wrapped each wire event in { timestamp, message: { type, payload } }.
    const nested = asRecord(rec.message);
    const event = nested?.type === "StatusUpdate" || nested?.type === "TurnBegin" || nested?.type === "SteerInput"
      ? nested : rec;
    const type = str(event.type);
    const payload = asRecord(event.payload) ?? event;
    const step = asRecord(event.event);
    if (type === "llm.request" || step?.type === "step.begin" ||
        type === "agent.turn.started" || type === "agent.switched") {
      finishStep();
      if (type === "llm.request") requestModel = str(event.model);
      continue;
    }
    const at = parseTime(rec.time ?? rec.timestamp ?? rec.created_at ?? event.timestamp);
    if (!at || !inYear(at, year)) continue;
    if (["turn.prompt", "TurnBegin", "SteerInput"].includes(type)) {
      finishStep();
      const origin = asRecord(event.origin);
      if (origin && origin.kind !== "user") continue;
      addPrompt(session, payload.user_input ?? payload.input ?? payload);
      touch(session, at);
      continue;
    }

    let source = payload;
    let model = str(payload.model) || str(event.model) || str(rec.model);
    if (type === "usage.record") {
      if (event.usageScope && event.usageScope !== "turn") continue;
    } else if (type === "context.append_loop_event" && step?.type === "step.end") {
      source = step;
      model = str(step.model);
    } else if (type === "agent.message.appended" || type === "human.agent.message.appended") {
      const message = asRecord(event.message);
      if (asRecord(message?.message)?.role !== "assistant") continue;
      source = asRecord(message?.meta) ?? {};
      model = str(asRecord(source.model)?.model) || str(source.model);
    } else if (type !== "StatusUpdate") {
      continue;
    }

    const usage = asRecord(source.token_usage ?? source.usage);
    if (!usage) continue;
    const tokens = kimiUsage(usage);
    if (!tokenTotal(tokens)) continue;
    const id = str(source.messageId ?? source.message_id ?? source.id);
    const reported = str(usage.model) || model;
    const actual = /^(?:agent-loop|subagent|unknown)$/i.test(reported) ? "" : reported;
    if (type === "StatusUpdate") {
      record(id, actual, tokens, at);
      continue;
    }
    const direct = type === "usage.record";
    if (pending && ((pending.id && id && pending.id !== id) || (direct && pending.direct))) {
      finishStep();
    }
    if (!pending) {
      pending = { id, model: actual, tokens, at, direct };
    } else {
      pending.id ||= id;
      if (direct) {
        pending.direct = true;
        pending.tokens = tokens;
        pending.at = at;
        pending.model = actual || pending.model;
      } else {
        pending.model ||= actual;
      }
    }
  }
  finishStep();
}

export const kimiAdapter: AgentAdapter = {
  id: "kimi",
  label: "Kimi Code",
  scan(options: ScanOptions) {
    return safeScan("kimi", options, (scan) => {
      const appData = appDataRoot(options.home, options.platform ?? process.platform, options.env ?? {});
      const roots = [
        options.env?.KIMI_CODE_HOME || path.join(options.home, ".kimi-code"),
        options.env?.KIMI_SHARE_DIR || path.join(options.home, ".kimi"),
        path.join(appData, "kimi-desktop", "daimon-share", "daimon", "runtime", "kimi-code", "home"),
      ];
      const seen = new Set<string>();
      for (const base of new Set(roots)) {
        const root = path.join(base, "sessions");
        if (!isDir(root)) continue;
        scan.detected = true;
        const files = walkFiles(root, (_file, name) => name.endsWith(".jsonl") && name !== "context.jsonl");
        for (const file of files) {
          const key = path.relative(root, file);
          if (seen.has(key)) continue;
          const session = makeSession("kimi", key, 0);
          ingestWire(file, session, options.year);
          if (session.activity.length) {
            scan.sessions.push(session);
            seen.add(key);
          }
        }
      }
    });
  },
};
