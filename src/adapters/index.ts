import type { AdapterScan, AgentAdapter, ScanOptions } from "../types.js";
import { codebuddyAdapter, workbuddyAdapter } from "./buddy.js";
import { claudeCodeAdapter, qoderAdapter } from "./claude-code.js";
import { clineAdapter, rooAdapter } from "./cline-family.js";
import { codexAdapter } from "./codex.js";
import { copilotChatAdapter } from "./copilot-chat.js";
import { copilotAdapter } from "./copilot.js";
import { cursorAdapter } from "./cursor.js";
import { deepseekAdapter } from "./deepseek.js";
import { antigravityAdapter, geminiAdapter } from "./gemini.js";
import { hermesAdapter } from "./hermes.js";
import { kimiAdapter } from "./kimi.js";
import { kiloAdapter, opencodeAdapter } from "./opencode.js";
import { openclawAdapter, piAdapter } from "./pi.js";
import { qwenAdapter } from "./qwen.js";

export const ADAPTERS: AgentAdapter[] = [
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
  kiloAdapter,
  copilotChatAdapter,
  antigravityAdapter,
  deepseekAdapter,
  openclawAdapter,
  piAdapter,
  hermesAdapter,
  qoderAdapter,
  codebuddyAdapter,
  workbuddyAdapter,
];

export function scanAll(options: ScanOptions): AdapterScan[] {
  return ADAPTERS.map((adapter) => adapter.scan(options));
}
