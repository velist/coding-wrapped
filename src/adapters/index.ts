import type { AdapterScan, ScanOptions } from "../types.js";
import { claudeCodeAdapter } from "./claude-code.js";
import { clineAdapter, rooAdapter } from "./cline-family.js";
import { codexAdapter } from "./codex.js";
import { copilotAdapter } from "./copilot.js";
import { cursorAdapter } from "./cursor.js";
import { geminiAdapter } from "./gemini.js";
import { kimiAdapter } from "./kimi.js";
import { opencodeAdapter } from "./opencode.js";
import { qwenAdapter } from "./qwen.js";

export const ADAPTERS = [
  claudeCodeAdapter,
  codexAdapter,
  cursorAdapter,
  opencodeAdapter,
  geminiAdapter,
  kimiAdapter,
  qwenAdapter,
  copilotAdapter,
  clineAdapter,
  rooAdapter,
];

export function scanAll(options: ScanOptions): AdapterScan[] {
  const results: AdapterScan[] = [];
  let claudeCounted = false;
  for (const adapter of ADAPTERS) {
    const scan = adapter.scan({ ...options, claudeCounted });
    results.push(scan);
    if (adapter.id === "claude-code") {
      claudeCounted = scan.sessions.some(
        (session) =>
          session.tokens.input + session.tokens.output + session.tokens.cacheRead + session.tokens.cacheWrite >
          0,
      );
    }
  }
  return results;
}
