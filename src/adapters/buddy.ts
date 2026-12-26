import path from "node:path";
import { AGENT_LABELS, type AgentAdapter, type ScanOptions, type SessionRecord } from "../types.js";
import { isDir, walkFiles } from "../util/fs.js";
import { asRecord, num, readJsonlFile, str } from "../util/jsonl.js";
import { inYear, parseTime, tokenTotal } from "../util/time.js";
import { addPrompt, addUsage, makeSession, messageUsage, safeScan, touch } from "./common.js";

function providerUsage(provider: Record<string, unknown>) {
  const raw = messageUsage(provider.rawUsage);
  if (raw && tokenTotal(raw)) return raw;
  const usage = asRecord(provider.usage);
  if (!usage) return null;
  const details = Array.isArray(usage.inputTokensDetails) ? usage.inputTokensDetails : [];
  const cached = details.reduce((sum, entry) => sum + num(asRecord(entry)?.cached_tokens), 0);
  return {
    input: Math.max(0, num(usage.inputTokens) - cached),
    output: num(usage.outputTokens), cacheRead: cached, cacheWrite: 0,
  };
}

function scanProjects(id: "codebuddy" | "workbuddy", roots: string[], options: ScanOptions) {
  return safeScan(id, options, (scan) => {
    const sessions = new Map<string, SessionRecord>();
    const seen = new Set<string>();
    for (const root of new Set(roots)) {
      const projects = path.join(root, "projects");
      if (!isDir(projects)) continue;
      scan.detected = true;
      for (const file of walkFiles(projects, (_file, name) => name.endsWith(".jsonl"))) {
        const dir = path.dirname(file);
        const parent = path.basename(dir) === "subagents" ? path.basename(path.dirname(dir)) : "";
        for (const row of readJsonlFile(file)) {
          const rec = asRecord(row);
          const at = parseTime(rec?.timestamp);
          if (!rec || !at || !inYear(at, options.year)) continue;
          const key = str(rec.sessionId) || path.basename(file, ".jsonl");
          const sessionKey = parent || key;
          const session = sessions.get(sessionKey) ?? makeSession(id, sessionKey, at);
          if (rec.type === "message" && rec.role === "user") {
            addPrompt(session, rec.content);
          } else if ((rec.type === "message" && rec.role === "assistant") || rec.type === "function_call") {
            const provider = asRecord(rec.providerData);
            if (!provider) continue;
            const usage = providerUsage(provider);
            if (!usage || !tokenTotal(usage)) continue;
            const step = provider.messageId && provider.stepSeq != null
              ? str(provider.messageId) + ":" + num(provider.stepSeq) : str(rec.id);
            if (step && seen.has(key + ":" + step)) continue;
            if (step) seen.add(key + ":" + step);
            const model = str(provider.model) || str(provider.requestModelId).replace(/^custom-[\w-]+:/, "");
            addUsage(session, usage, model);
            session.turns += 1;
          } else continue;
          sessions.set(sessionKey, session);
          touch(session, at);
        }
      }
    }
    for (const session of sessions.values()) scan.sessions.push(session);
  });
}

export const codebuddyAdapter: AgentAdapter = {
  id: "codebuddy",
  label: AGENT_LABELS.codebuddy,
  scan(options) {
    return scanProjects("codebuddy", [options.env?.CODEBUDDY_CONFIG_DIR || path.join(options.home, ".codebuddy")], options);
  },
};

export const workbuddyAdapter: AgentAdapter = {
  id: "workbuddy",
  label: AGENT_LABELS.workbuddy,
  scan(options) {
    return scanProjects("workbuddy", [
      options.env?.WORKBUDDY_CONFIG_DIR || path.join(options.home, ".workbuddy"),
      path.join(options.home, ".workbuddy-ai"),
    ], options);
  },
};
