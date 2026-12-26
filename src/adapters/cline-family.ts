import path from "node:path";
import type { AgentAdapter, AgentId, ScanOptions } from "../types.js";
import { isDir, listDir, readText } from "../util/fs.js";
import { asRecord, num, str } from "../util/jsonl.js";
import { vscodeUserRoots } from "../util/paths.js";
import { countPhrases } from "../util/phrases.js";
import { inYear, parseTime } from "../util/time.js";
import { addUsage, makeSession, noteCoverage, safeScan, touch } from "./common.js";

function parseMaybeJson(text: string): Record<string, unknown> | null {
  try {
    return asRecord(JSON.parse(text));
  } catch {
    return null;
  }
}

function modelFromHistory(file: string): string {
  const raw = readText(file);
  if (!raw) return "";
  const tagged = raw.match(/<model>([^<]+)<\/model>/);
  if (tagged?.[1]) return tagged[1].trim();
  return "";
}

function scanExtension(
  id: AgentId,
  extensionId: string,
  cacheInclusive: boolean,
  options: ScanOptions,
) {
  return safeScan(id, options, (scan) => {
    const roots = vscodeUserRoots(
      options.home,
      options.platform ?? process.platform,
      options.env ?? process.env,
    );
    const seenTasks = new Set<string>();
    for (const userRoot of roots) {
      const tasks = path.join(userRoot, "globalStorage", extensionId, "tasks");
      if (!isDir(tasks)) continue;
      scan.detected = true;
      for (const taskId of listDir(tasks)) {
        if (seenTasks.has(taskId)) continue;
        const dir = path.join(tasks, taskId);
        const raw = readText(path.join(dir, "ui_messages.json"));
        if (!raw) continue;
        let messages: unknown;
        try {
          messages = JSON.parse(raw.replace(/^\uFEFF/, ""));
        } catch {
          continue;
        }
        if (!Array.isArray(messages)) continue;
        const session = makeSession(id, taskId, 0);
        session.model = modelFromHistory(path.join(dir, "api_conversation_history.json"));
        for (const item of messages) {
          const msg = asRecord(item);
          if (!msg) continue;
          const at = parseTime(msg.ts);
          const say = str(msg.say) || str(msg.ask);
          if (say === "task" || say === "user_feedback") {
            session.prompts += 1;
            const phrases = countPhrases(str(msg.text));
            session.polite += phrases.polite;
            session.pushback += phrases.pushback;
          }
          if (at && inYear(at, options.year)) {
            touch(session, at);
            noteCoverage(scan, at);
          }
          if (say !== "api_req_started") continue;
          const payload = parseMaybeJson(str(msg.text));
          if (!payload) continue;
          if (at && !inYear(at, options.year)) continue;
          let input = num(payload.tokensIn);
          const cacheRead = num(payload.cacheReads);
          const cacheWrite = num(payload.cacheWrites);
          if (cacheInclusive && input >= cacheRead + cacheWrite) {
            input -= cacheRead + cacheWrite;
          }
          addUsage(
            session,
            {
              input,
              output: num(payload.tokensOut),
              cacheRead,
              cacheWrite,
            },
            str(asRecord(msg.modelInfo)?.modelId) || session.model,
          );
          session.turns += 1;
        }
        if (session.activity.length || session.turns) {
          scan.sessions.push(session);
          seenTasks.add(taskId);
        }
      }
    }
  });
}

export const clineAdapter: AgentAdapter = {
  id: "cline",
  label: "Cline",
  scan(options) {
    return scanExtension("cline", "saoudrizwan.claude-dev", false, options);
  },
};

export const rooAdapter: AgentAdapter = {
  id: "roo",
  label: "Roo Code",
  scan(options) {
    return scanExtension("roo", "rooveterinaryinc.roo-cline", true, options);
  },
};
