export const AGENT_IDS = [
  "claude-code",
  "codex",
  "cursor",
  "opencode",
  "gemini",
  "kimi",
  "qwen",
  "copilot",
  "cline",
  "roo",
  "kilo",
  "copilot-chat",
  "antigravity",
  "deepseek",
  "openclaw",
  "pi",
  "hermes",
  "qoder",
  "codebuddy",
  "workbuddy",
] as const;

export type AgentId = (typeof AGENT_IDS)[number];

export const AGENT_LABELS: Record<AgentId, string> = {
  "claude-code": "Claude Code",
  codex: "Codex CLI",
  cursor: "Cursor",
  opencode: "OpenCode",
  gemini: "Gemini CLI",
  kimi: "Kimi Code",
  qwen: "Qwen Code",
  copilot: "GitHub Copilot CLI",
  cline: "Cline",
  roo: "Roo Code",
  kilo: "Kilo Code",
  "copilot-chat": "VS Code Copilot Chat",
  antigravity: "Antigravity",
  deepseek: "DeepSeek Harness",
  openclaw: "OpenClaw",
  pi: "Pi",
  hermes: "Hermes Agent",
  qoder: "Qoder",
  codebuddy: "CodeBuddy",
  workbuddy: "WorkBuddy",
};

export interface TokenBucket {
  input: number;
  output: number;
  cacheRead: number;
  cacheWrite: number;
}

export interface SessionRecord {
  agent: AgentId;
  sessionKey: string;
  startedAt: number;
  endedAt: number;
  model: string;
  /** Per-call attribution. The empty key holds usage without a reported model. */
  modelUsage?: Map<string, TokenBucket>;
  tokens: TokenBucket;
  turns: number;
  prompts: number;
  polite: number;
  pushback: number;
  activity: number[];
}

export interface AdapterScan {
  id: AgentId;
  label: string;
  detected: boolean;
  sessions: SessionRecord[];
  warnings: string[];
  coverageStart: number | null;
  coverageEnd: number | null;
}

export interface ScanOptions {
  home: string;
  year: number;
  platform?: NodeJS.Platform;
  env?: NodeJS.ProcessEnv;
}

export interface AgentAdapter {
  id: AgentId;
  label: string;
  scan(options: ScanOptions): AdapterScan;
}

export interface NamedShare {
  id: string;
  name: string;
  tokens: number;
  sessions: number;
  share: number;
}

export interface ModelShare {
  name: string;
  tokens: number;
  share: number;
  agents: string[];
}

export interface LoyaltyBadge {
  id: "loyalist" | "commander" | "wanderer" | "regular";
  zh: string;
  en: string;
}

export interface Persona {
  id: string;
  zh: string;
  en: string;
  zhLine: string;
  enLine: string;
  also?: Omit<Persona, "also">[];
}

export interface WrappedReport {
  year: number;
  demo: boolean;
  generatedAt: string;
  coverageStart: string | null;
  coverageEnd: string | null;
  coverageNoteZh: string;
  coverageNoteEn: string;
  agentsDetected: { id: AgentId; label: string }[];
  totals: {
    tokens: number;
    input: number;
    output: number;
    cacheRead: number;
    cacheWrite: number;
    sessions: number;
    prompts: number;
    turns: number;
    estimatedCostUsd: number;
    cacheHitRate: number;
    booksSanti: number;
  };
  favoriteAgent: NamedShare | null;
  favoriteModel: string;
  latestNight: {
    at: string | null;
    dateLabel: string;
    timeLabel: string;
    hour: number | null;
  };
  agentShares: NamedShare[];
  topModels: ModelShare[];
  unattributedTokens: number;
  loyalty: LoyaltyBadge;
  hourly: number[];
  longestStreakDays: number;
  busiestDay: { date: string; tokens: number; sessions: number } | null;
  busiestWeek: { label: string; tokens: number } | null;
  politeCount: number;
  pushbackCount: number;
  avgTurnsPerSession: number;
  /** Only sessions for which both halves of the conversation were available. */
  pairedDialogue?: { prompts: number; turns: number };
  longestSession: { turns: number; minutes: number } | null;
  persona: Persona;
  tokenDataPartial: boolean;
}
