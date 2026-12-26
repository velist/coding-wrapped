import path from "node:path";
import type { AdapterScan, AgentAdapter, ScanOptions } from "../types.js";
import { isDir, listDir, readText } from "../util/fs.js";
import { asRecord, num, parseRecord, str } from "../util/jsonl.js";
import { vscodeUserRoots } from "../util/paths.js";
import { inYear, parseTime } from "../util/time.js";
import { addPrompt, addUsage, makeSession, safeScan, touch } from "./common.js";

export function scanExtension(
  scan: AdapterScan,
  extensionId: string,
  cacheInclusive: boolean,
  options: ScanOptions,
) {
  const roots = vscodeUserRoots(options.home, options.platform ?? process.platform, options.env ?? {});
  const folders = roots.map((root) => path.join(root, "globalStorage", extensionId, "tasks"));
  if (scan.id === "cline") folders.push(path.join(options.home, ".cline", "data", "tasks"));
  const seen = new Set(scan.sessions.map((s) => s.sessionKey));
  for (const tasks of folders) {
    if (!isDir(tasks)) continue;
    scan.detected = true;
    for (const taskId of listDir(tasks)) {
      if (seen.has(taskId)) continue;
      const raw = readText(path.join(tasks, taskId, "ui_messages.json"));
      if (!raw) continue;
      let messages: unknown;
      try {
        messages = JSON.parse(raw.replace(/^\uFEFF/, ""));
      } catch {
        continue;
      }
      if (!Array.isArray(messages)) continue;
      const session = makeSession(scan.id, taskId, 0);
      for (const item of messages) {
        const msg = asRecord(item);
        if (!msg) continue;
        const at = parseTime(msg.ts ?? msg.timestamp);
        if (!at || !inYear(at, options.year)) continue;
        const say = str(msg.say) || str(msg.ask);
        if (say === "task" || say === "user_feedback") {
          addPrompt(session, msg.text);
        } else if (say === "api_req_started") {
          const payload = parseRecord(msg.text);
          if (!payload) continue;
          let input = num(payload.tokensIn);
          const cacheRead = num(payload.cacheReads);
          const cacheWrite = num(payload.cacheWrites);
          if (cacheInclusive && input >= cacheRead + cacheWrite) input -= cacheRead + cacheWrite;
          // Conversation text can contain example <model> tags. Only trust this request's metadata.
          const info = asRecord(payload.modelInfo) ?? asRecord(msg.modelInfo);
          const model = str(payload.modelId) || str(payload.model) || str(info?.modelId);
          addUsage(session, { input, output: num(payload.tokensOut), cacheRead, cacheWrite }, model);
          session.turns += 1;
        } else continue;
        touch(session, at);
      }
      if (session.activity.length) {
        scan.sessions.push(session);
        seen.add(taskId);
      }
    }
  }
}

export const clineAdapter: AgentAdapter = {
  id: "cline",
  label: "Cline",
  scan(options) {
    return safeScan("cline", options, (scan) => scanExtension(scan, "saoudrizwan.claude-dev", false, options));
  },
};

export const rooAdapter: AgentAdapter = {
  id: "roo",
  label: "Roo Code",
  scan(options) {
    return safeScan("roo", options, (scan) => scanExtension(scan, "rooveterinaryinc.roo-cline", true, options));
  },
};
