import { AGENT_IDS, type AdapterScan, type AgentAdapter, type AgentId, type ScanOptions } from "../types.js";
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
import { scanExternal } from "./external.js";
import { blankScan } from "./common.js";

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
  ...(["grok-build", "oh-my-pi", "minimax-code", "zcode"] as AgentId[]).map((id) => ({
    id,
    label: blankScan(id).label,
    scan: () => blankScan(id),
  })),
];

export function scanAll(options: ScanOptions): AdapterScan[] {
  const source = options.source ?? "auto";
  const native = source === "auto" || source === "native"
    ? ADAPTERS.map((adapter) => adapter.scan(options))
      .sort((a, b) => AGENT_IDS.indexOf(a.id) - AGENT_IDS.indexOf(b.id))
    : [];
  return [...native, ...scanExternal(options)];
}
