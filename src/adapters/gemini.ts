import path from "node:path";
import type { AgentAdapter, ScanOptions, SessionRecord } from "../types.js";
import { isDir, readText, walkFiles } from "../util/fs.js";
import { asRecord, num, parseJsonlText, str } from "../util/jsonl.js";
import { countPhrases, extractUserText } from "../util/phrases.js";
import { inYear, parseTime } from "../util/time.js";
import { addUsage, makeSession, noteCoverage, safeScan, touch } from "./common.js";

function tokensOf(msg: Record<string, unknown>) {
  const tokens = asRecord(msg.tokens);
  if (!tokens) return null;
  const cached = num(tokens.cached);
  const inputRaw = num(tokens.input);
  const output = num(tokens.output) + num(tokens.thoughts);
  const tool = num(tokens.tool);
  const total = num(tokens.total);
  let input = inputRaw;
  if (total === 0 || total === inputRaw + num(tokens.output) + num(tokens.thoughts) + tool) {
    input = Math.max(0, inputRaw - cached);
  }
  return { input: input + tool, output, cacheRead: cached, cacheWrite: 0 };
}

function ingestMessage(
  session: SessionRecord,
  msg: Record<string, unknown>,
  options: ScanOptions,
  scan: ReturnType<typeof safeScan>,
  seen: Set<string>,
) {
  const at = parseTime(msg.timestamp);
  const type = str(msg.type);
  if (type === "user") {
    session.prompts += 1;
    const phrases = countPhrases(extractUserText(msg.content ?? msg));
    session.polite += phrases.polite;
    session.pushback += phrases.pushback;
  }
  if (at && inYear(at, options.year)) {
    touch(session, at);
    noteCoverage(scan, at);
  }
  if (type !== "gemini" && type !== "model") return;
  const id = str(msg.id);
  if (id) {
    if (seen.has(id)) return;
    seen.add(id);
  }
  const usage = tokensOf(msg);
  if (usage && (!at || inYear(at, options.year))) {
    addUsage(session, usage, str(msg.model));
    session.turns += 1;
  }
}

function ingestFile(file: string, options: ScanOptions, scan: ReturnType<typeof safeScan>) {
  const raw = readText(file);
  if (!raw) return;
  const session = makeSession("gemini", path.basename(file), 0);
  const seen = new Set<string>();
  if (file.endsWith(".jsonl")) {
    for (const row of parseJsonlText(raw)) {
      const rec = asRecord(row);
      if (!rec || rec.$set || rec.$rewindTo) continue;
      ingestMessage(session, rec, options, scan, seen);
    }
  } else {
    try {
      const doc = asRecord(JSON.parse(raw));
      const messages = Array.isArray(doc?.messages) ? doc!.messages : [];
      for (const msg of messages) {
        const rec = asRecord(msg);
        if (rec) ingestMessage(session, rec, options, scan, seen);
      }
    } catch {
      return;
    }
  }
  if (session.activity.length || session.turns) scan.sessions.push(session);
}

export const geminiAdapter: AgentAdapter = {
  id: "gemini",
  label: "Gemini CLI",
  scan(options: ScanOptions) {
    return safeScan("gemini", options, (scan) => {
      const roots = [
        path.join(options.home, ".gemini", "tmp"),
        path.join(options.home, ".gemini", "antigravity-cli", "brain"),
      ];
      if (!roots.some(isDir)) return;
      scan.detected = true;
      for (const root of roots) {
        const files = walkFiles(
          root,
          (_f, name) =>
            (name.startsWith("session-") || name.endsWith(".json") || name.endsWith(".jsonl")) &&
            (name.endsWith(".json") || name.endsWith(".jsonl")),
          7,
        );
        for (const file of files) ingestFile(file, options, scan);
      }
    });
  },
};
