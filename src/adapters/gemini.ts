import path from "node:path";
import type { AdapterScan, AgentAdapter, ScanOptions, SessionRecord } from "../types.js";
import { isDir, readText, walkFiles } from "../util/fs.js";
import { asRecord, num, parseJsonlText, parseRecord, str } from "../util/jsonl.js";
import { inYear, parseTime } from "../util/time.js";
import { addPrompt, addUsage, makeSession, messageUsage, safeScan, touch } from "./common.js";

function tokensOf(msg: Record<string, unknown>) {
  const tokens = asRecord(msg.tokens);
  if (!tokens) return messageUsage(msg.usage ?? msg);
  const cached = num(tokens.cached);
  const input = num(tokens.input);
  const output = num(tokens.output) + num(tokens.thoughts);
  const tool = num(tokens.tool);
  const total = num(tokens.total);
  const inclusive = !total || total === input + output + tool;
  return { input: Math.max(0, input - (inclusive ? cached : 0)) + tool, output, cacheRead: cached, cacheWrite: 0 };
}

function ingestFile(file: string, year: number, scan: AdapterScan, sessions: Map<string, SessionRecord>, seen: Set<string>) {
  const raw = readText(file);
  if (!raw) return;
  const doc = file.endsWith(".jsonl") ? null : parseRecord(raw);
  const rows = doc ? doc.messages : parseJsonlText(raw);
  if (!Array.isArray(rows)) return;
  const id = str(doc?.sessionId) || str(asRecord(rows[0])?.sessionId) ||
    (path.basename(file) === "transcript_full.jsonl" ? path.basename(path.resolve(file, "../../..")) : path.parse(file).name);
  const session = sessions.get(id) ?? makeSession(scan.id, id, 0);

  // Gemini appends the same message again when usage arrives. Keep the last populated version.
  const messages = new Map<string, Record<string, unknown>>();
  function collect(item: unknown) {
    const msg = asRecord(item);
    if (!msg) return;
    const key = str(msg.id) || (msg.step_index != null ? String(msg.step_index) : "");
    if (!key) messages.set(file + ":" + messages.size, msg);
    else if (!messages.has(key) || msg.tokens || msg.usage || msg.type === "PLANNER_RESPONSE") messages.set(key, msg);
  }
  for (const row of rows) {
    const updates = asRecord(asRecord(row)?.$set)?.messages;
    if (Array.isArray(updates)) updates.forEach(collect);
    else collect(row);
  }
  for (const [key, msg] of messages) {
    const at = parseTime(msg.timestamp ?? msg.created_at);
    if (!at || !inYear(at, year) || seen.has(id + ":" + key)) continue;
    if (msg.type === "user" || msg.type === "USER_INPUT") {
      addPrompt(session, msg.content);
    } else if (msg.type === "model" || msg.type === "gemini" ||
               (msg.type === "PLANNER_RESPONSE" && msg.status === "DONE")) {
      const usage = tokensOf(msg);
      if (usage) addUsage(session, usage, str(msg.model));
      session.turns += 1;
    } else continue;
    seen.add(id + ":" + key);
    touch(session, at);
    sessions.set(id, session);
  }
}

function scanRoots(id: "gemini" | "antigravity", roots: string[], options: ScanOptions) {
  return safeScan(id, options, (scan) => {
    const sessions = new Map<string, SessionRecord>();
    const seen = new Set<string>();
    for (const root of roots) {
      if (!isDir(root)) continue;
      scan.detected = true;
      const files = walkFiles(root, (file, name) =>
        /\.jsonl?$/.test(name) && (name.startsWith("session-") || name === "transcript_full.jsonl" ||
          file.includes(path.sep + "chats" + path.sep)), 8);
      for (const file of files) ingestFile(file, options.year, scan, sessions, seen);
    }
    for (const session of sessions.values()) scan.sessions.push(session);
  });
}

export const geminiAdapter: AgentAdapter = {
  id: "gemini",
  label: "Gemini CLI",
  scan(options) {
    const home = options.env?.GEMINI_CLI_HOME || options.home;
    return scanRoots("gemini", [path.join(home, ".gemini", "tmp")], options);
  },
};

export const antigravityAdapter: AgentAdapter = {
  id: "antigravity",
  label: "Antigravity",
  scan(options) {
    const base = options.env?.GEMINI_HOME || path.join(options.home, ".gemini");
    const roots = ["antigravity-cli", "antigravity", "antigravity-ide", "antigravity-acp"];
    return scanRoots("antigravity", roots.map((name) => path.join(base, name, "brain")), options);
  },
};
