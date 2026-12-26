import path from "node:path";
import type { AgentAdapter, ScanOptions, SessionRecord, TokenBucket } from "../types.js";
import { isDir, walkFiles } from "../util/fs.js";
import { asRecord, readJsonlFile, str } from "../util/jsonl.js";
import { extractUserText } from "../util/phrases.js";
import { inYear, parseTime } from "../util/time.js";
import { addPrompt, addUsage, makeSession, messageUsage, noteCoverage, safeScan, touch } from "./common.js";

interface UsageHit extends TokenBucket {
  id: string;
  at: number;
  model: string;
}

function ingestTranscript(filePath: string, session: SessionRecord, year: number, hits: Map<string, UsageHit>) {
  const rows = readJsonlFile(filePath);
  for (const row of rows) {
    const rec = asRecord(row);
    if (!rec) continue;
    const at = parseTime(rec.timestamp);
    if (!at || !inYear(at, year)) continue;
    const type = str(rec.type);
    if (type === "user") {
      const text = extractUserText(rec.message ?? rec);
      if (text) addPrompt(session, text);
      touch(session, at);
      continue;
    }
    if (type !== "assistant") continue;
    const message = asRecord(rec.message);
    const counters = asRecord(message?.usage ?? rec.usage);
    const usage = messageUsage(counters);
    if (!usage) continue;
    const id = str(message?.id) || str(rec.uuid) || `${filePath}:${hits.size}`;
    const prev = hits.get(id);
    hits.set(id, {
      id,
      at: prev?.at ?? at,
      model: str(counters?.model) || str(message?.model) || str(rec.model) || prev?.model || "",
      input: Math.max(prev?.input ?? 0, usage.input),
      output: Math.max(prev?.output ?? 0, usage.output),
      cacheRead: Math.max(prev?.cacheRead ?? 0, usage.cacheRead),
      cacheWrite: Math.max(prev?.cacheWrite ?? 0, usage.cacheWrite),
    });
  }
}

function scanProjects(id: "claude-code" | "qoder", roots: string[], options: ScanOptions) {
  return safeScan(id, options, (scan) => {
    const seenMessages = new Set<string>();
    for (const root of new Set(roots)) {
      const projects = path.join(root, "projects");
      const history = path.join(root, "history.jsonl");
      if (!isDir(root)) continue;
      scan.detected = true;

      const files = walkFiles(
        projects,
        (_full, name) => name.endsWith(".jsonl"),
        6,
      );
      const bySession = new Map<string, { session: SessionRecord; hits: Map<string, UsageHit> }>();

      for (const file of files) {
        const base = path.basename(file, ".jsonl");
        const parent = path.basename(path.dirname(file));
        const key = parent === "subagents" ? `${path.basename(path.dirname(path.dirname(file)))}:${base}` : base;
        let bucket = bySession.get(key);
        if (!bucket) {
          bucket = { session: makeSession(id, key, 0), hits: new Map() };
          bySession.set(key, bucket);
        }
        ingestTranscript(file, bucket.session, options.year, bucket.hits);
      }

      for (const { session, hits } of bySession.values()) {
        for (const hit of hits.values()) {
          const key = hit.id + ":" + hit.at + ":" + hit.model;
          if (seenMessages.has(key)) continue;
          seenMessages.add(key);
          touch(session, hit.at);
          noteCoverage(scan, hit.at);
          addUsage(session, hit, hit.model);
          session.turns += 1;
        }
        if (session.activity.length || session.prompts) scan.sessions.push(session);
      }

      // history.jsonl survives transcript rotation; use it only for prompts and coverage.
      if (id !== "claude-code") continue;
      const seenHistory = new Set(scan.sessions.map((s) => s.sessionKey));
      const historySessions = new Map<string, SessionRecord>();
      for (const row of readJsonlFile(history)) {
        const rec = asRecord(row);
        if (!rec) continue;
        const at = parseTime(rec.timestamp ?? rec.ts);
        if (!at || !inYear(at, options.year)) continue;
        noteCoverage(scan, at);
        const key = str(rec.sessionId) || `history-${at}`;
        if (seenHistory.has(key)) continue;
        const session = historySessions.get(key) ?? makeSession(id, key, at);
        addPrompt(session, rec.display ?? rec);
        touch(session, at);
        historySessions.set(key, session);
      }
      for (const session of historySessions.values()) scan.sessions.push(session);

      if (scan.coverageStart && scan.coverageEnd) {
        const days = (scan.coverageEnd - scan.coverageStart) / 86400000;
        if (days < 360) {
          scan.warnings.push("claude-coverage-partial");
        }
      }
    }
  });
}

export const claudeCodeAdapter: AgentAdapter = {
  id: "claude-code",
  label: "Claude Code",
  scan(options) {
    return scanProjects("claude-code", [options.env?.CLAUDE_CONFIG_DIR || path.join(options.home, ".claude")], options);
  },
};

export const qoderAdapter: AgentAdapter = {
  id: "qoder",
  label: "Qoder",
  scan(options) {
    return scanProjects("qoder", [
      options.env?.QODER_CONFIG_DIR || path.join(options.home, ".qoder"),
      options.env?.QODERCN_CONFIG_DIR || path.join(options.home, ".qoder-cn"),
    ], options);
  },
};
