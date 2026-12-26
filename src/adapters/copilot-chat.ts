import path from "node:path";
import type { AgentAdapter } from "../types.js";
import { isDir, listDir, readText, walkFiles } from "../util/fs.js";
import { asRecord, num, parseRecord, readJsonlFile, str } from "../util/jsonl.js";
import { vscodeUserRoots } from "../util/paths.js";
import { inYear, parseTime } from "../util/time.js";
import { addPrompt, addUsage, makeSession, safeScan, touch } from "./common.js";

// VS Code appends patches to the initial snapshot. Replay just the fields used below,
// so interim token counts cannot be added to a later, completed response.
function readChat(file: string) {
  if (file.endsWith(".json")) return parseRecord(readText(file));
  let chat: Record<string, unknown> | null = null;
  const fields = new Set(["modelTotals", "promptTokens", "completionTokens", "modelId", "timestamp",
    "responseTimestamp", "result", "agent", "isSystemInitiated", "message"]);
  for (const row of readJsonlFile(file)) {
    const entry = asRecord(row);
    if (!entry) continue;
    if (entry.kind === 0) {
      chat = parseRecord(entry.v);
      continue;
    }
    if (!chat || !Array.isArray(entry.k) || entry.k[0] !== "requests") continue;
    const requests = Array.isArray(chat.requests) ? chat.requests : [];
    const [, index, field] = entry.k;
    if (entry.k.length === 1) {
      const items = Array.isArray(entry.v) ? entry.v : [];
      if (entry.kind === 1) chat.requests = items;
      if (entry.kind === 2) {
        const end = typeof entry.i === "number" ? entry.i : requests.length;
        chat.requests = requests.slice(0, end).concat(items);
      }
    } else if (Number.isInteger(index) && index >= 0 && index < requests.length) {
      if (entry.k.length === 2 && entry.kind === 1) requests[index] = entry.v;
      const request = asRecord(requests[index]);
      if (!request || entry.k.length !== 3 || !fields.has(field)) continue;
      if (entry.kind === 1) request[field] = entry.v;
      if (entry.kind === 3) delete request[field];
    }
  }
  return chat;
}

export const copilotChatAdapter: AgentAdapter = {
  id: "copilot-chat",
  label: "VS Code Copilot Chat",
  scan(options) {
    return safeScan("copilot-chat", options, (scan) => {
      const roots = vscodeUserRoots(options.home, options.platform ?? process.platform, options.env ?? {});
      const seen = new Set<string>();
      for (const root of roots) {
        const storage = path.join(root, "workspaceStorage");
        const dirs = listDir(storage).map((id) => path.join(storage, id, "chatSessions"));
        dirs.push(path.join(root, "globalStorage", "emptyWindowChatSessions"));
        for (const dir of dirs) {
          if (!isDir(dir)) continue;
          scan.detected = true;
          const files = walkFiles(dir, (_f, name) => /\.jsonl?$/.test(name), 0);
          // Prefer the operation log over its legacy snapshot.
          files.sort((a, b) => Number(b.endsWith(".jsonl")) - Number(a.endsWith(".jsonl")));
          for (const file of files) {
            const chat = readChat(file);
            if (!chat || !Array.isArray(chat.requests)) continue;
            const id = str(chat.sessionId) || path.parse(file).name;
            if (seen.has(id)) continue;
            const session = makeSession("copilot-chat", id, 0);
            for (const item of chat.requests) {
              const req = asRecord(item);
              if (!req || req.isSystemInitiated) continue;
              const agent = asRecord(req.agent);
              const extension = str(asRecord(agent?.extensionId)?.value) || str(agent?.extensionId);
              if (extension && !/^(github\.copilot(-chat)?|vscode\.copilot-chat)$/i.test(extension)) continue;
              const at = parseTime(req.timestamp ?? req.responseTimestamp ?? chat.creationDate);
              if (!at || !inYear(at, options.year)) continue;
              touch(session, at);
              addPrompt(session, req.message);
              const meta = asRecord(asRecord(req.result)?.metadata);
              const totals = Array.isArray(req.modelTotals) ? req.modelTotals : [];
              if (totals.length) {
                for (const value of totals) {
                  const usage = asRecord(value);
                  if (!usage) continue;
                  const cached = num(usage.cachedTokens);
                  addUsage(session, {
                    input: Math.max(0, num(usage.inputTokens) - cached), output: num(usage.outputTokens),
                    cacheRead: cached, cacheWrite: 0,
                  }, str(usage.model));
                }
              } else {
                const usage = asRecord(meta?.usage) ?? meta;
                addUsage(session, {
                  input: num(req.promptTokens ?? usage?.promptTokens),
                  output: num(req.completionTokens ?? usage?.completionTokens),
                  cacheRead: 0, cacheWrite: 0,
                }, str(meta?.modelId) || str(req.modelId));
              }
              if (totals.length || req.result || req.response || req.completionTokens) session.turns += 1;
            }
            if (session.activity.length) {
              seen.add(id);
              scan.sessions.push(session);
            }
          }
        }
      }
    });
  },
};
