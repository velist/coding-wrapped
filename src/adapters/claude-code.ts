import path from "node:path";
import type { AgentAdapter, ScanOptions, SessionRecord } from "../types.js";
import { isDir, walkFiles } from "../util/fs.js";
import { asRecord, num, readJsonlFile, str } from "../util/jsonl.js";
import { countPhrases, extractUserText } from "../util/phrases.js";
import { inYear, parseTime } from "../util/time.js";
import { addUsage, makeSession, noteCoverage, safeScan, touch } from "./common.js";

interface UsageHit {
  id: string;
  at: number | null;
  model: string;
  input: number;
  output: number;
  cacheRead: number;
  cacheWrite: number;
}

function usageFrom(message: Record<string, unknown> | null): Omit<UsageHit, "id" | "at" | "model"> | null {
  const usage = asRecord(message?.usage);
  if (!usage) return null;
  return {
    input: num(usage.input_tokens),
    output: num(usage.output_tokens),
    cacheRead: num(usage.cache_read_input_tokens),
    cacheWrite: num(usage.cache_creation_input_tokens),
  };
}

function ingestTranscript(filePath: string, session: SessionRecord, year: number, hits: Map<string, UsageHit>) {
  const rows = readJsonlFile(filePath);
  for (const row of rows) {
    const rec = asRecord(row);
    if (!rec) continue;
    const at = parseTime(rec.timestamp);
    const type = str(rec.type);
    if (type === "user") {
      const text = extractUserText(rec.message ?? rec);
      if (text) {
        const phrases = countPhrases(text);
        session.prompts += 1;
        session.polite += phrases.polite;
        session.pushback += phrases.pushback;
      }
      if (at && inYear(at, year)) touch(session, at);
      continue;
    }
    if (type !== "assistant") {
      if (at && inYear(at, year)) touch(session, at);
      continue;
    }
    const message = asRecord(rec.message);
    const usage = usageFrom(message);
    if (!usage) continue;
    const id = str(message?.id) || str(rec.uuid) || `${filePath}:${hits.size}`;
    const prev = hits.get(id);
    hits.set(id, {
      id,
      at: prev?.at ?? at,
      model: str(message?.model) || str(rec.model) || prev?.model || "",
      input: Math.max(prev?.input ?? 0, usage.input),
      output: Math.max(prev?.output ?? 0, usage.output),
      cacheRead: Math.max(prev?.cacheRead ?? 0, usage.cacheRead),
      cacheWrite: Math.max(prev?.cacheWrite ?? 0, usage.cacheWrite),
    });
  }
}

export const claudeCodeAdapter: AgentAdapter = {
  id: "claude-code",
  label: "Claude Code",
  scan(options: ScanOptions) {
    return safeScan("claude-code", options, (scan) => {
      const root = path.join(options.home, ".claude");
      const projects = path.join(root, "projects");
      const history = path.join(root, "history.jsonl");
      if (!isDir(root) && !isDir(projects)) return;
      scan.detected = isDir(projects) || isDir(root);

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
          bucket = { session: makeSession("claude-code", key, 0), hits: new Map() };
          bySession.set(key, bucket);
        }
        ingestTranscript(file, bucket.session, options.year, bucket.hits);
      }

      for (const { session, hits } of bySession.values()) {
        for (const hit of hits.values()) {
          if (hit.at && !inYear(hit.at, options.year)) continue;
          if (hit.at) {
            touch(session, hit.at);
            noteCoverage(scan, hit.at);
          }
          addUsage(session, hit, hit.model);
          session.turns += 1;
        }
        if (session.activity.length || session.prompts) scan.sessions.push(session);
      }

      // history.jsonl survives transcript rotation; use it only for prompts and coverage.
      const seenHistory = new Set(scan.sessions.map((s) => s.sessionKey));
      for (const row of readJsonlFile(history)) {
        const rec = asRecord(row);
        if (!rec) continue;
        const at = parseTime(rec.timestamp ?? rec.ts);
        if (!at || !inYear(at, options.year)) continue;
        noteCoverage(scan, at);
        const key = str(rec.sessionId) || `history-${at}`;
        if (seenHistory.has(key)) continue;
        const session = makeSession("claude-code", key, at);
        const text = extractUserText(rec.display ?? rec);
        const phrases = countPhrases(text);
        session.prompts = 1;
        session.polite = phrases.polite;
        session.pushback = phrases.pushback;
        touch(session, at);
        scan.sessions.push(session);
        seenHistory.add(key);
      }

      if (scan.coverageStart && scan.coverageEnd) {
        const days = (scan.coverageEnd - scan.coverageStart) / 86400000;
        if (days < 360) {
          scan.warnings.push("claude-coverage-partial");
        }
      }
    });
  },
};
