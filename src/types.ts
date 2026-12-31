export const AGENT_IDS = [
  "claude-code",
  "codex",
  "cursor",
  "opencode",
  "gemini",
  "grok-build",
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
  "oh-my-pi",
  "hermes",
  "qoder",
  "minimax-code",
  "zcode",
  "codebuddy",
  "workbuddy",
] as const;

export type AgentId = (typeof AGENT_IDS)[number];

export type UsageSource = "native" | "magpie" | "cc-switch";
export type SourceMode = UsageSource | "auto";

export const AGENT_LABELS: Record<AgentId, string> = {
  "claude-code": "Claude Code",
  codex: "Codex CLI",
  cursor: "Cursor",
  opencode: "OpenCode",
  gemini: "Gemini CLI",
  "grok-build": "Grok Build",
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
  "oh-my-pi": "Oh My Pi",
  hermes: "Hermes Agent",
  qoder: "Qoder",
  "minimax-code": "MiniMax Code",
  zcode: "ZCode",
  codebuddy: "CodeBuddy",
  workbuddy: "WorkBuddy",
};

export interface TokenBucket {
  input: number;
  output: number;
  cacheRead: number;
  cacheWrite: number;
  /** Subset of cacheWrite kept by Magpie for Anthropic's 1-hour cache TTL. */
  cacheWrite1h?: number;
}

export interface UsageEvent {
  at: number;
  tokens: TokenBucket;
  model: string;
  requestId?: string;
  rollup?: boolean;
}

export interface SessionRecord {
  agent: AgentId;
  sessionKey: string;
  /** Collector that produced this session. Native logs are preferred when sources overlap. */
  source?: UsageSource;
  /** Stable request ids from the collector, used for cross-source deduplication. */
  requestIds?: string[];
  startedAt: number;
  endedAt: number;
  model: string;
  /** Per-call attribution. The empty key holds usage without a reported model. */
  modelUsage?: Map<string, TokenBucket>;
  tokens: TokenBucket;
  /** Request-level evidence used to reconcile overlapping external ledgers. */
  usageEvents?: UsageEvent[];
  /** Prompt tokens from calls whose provider did not report cache information. */
  cacheUnknownTokens?: number;
  cacheUnknownCalls?: number;
  turns: number;
  prompts: number;
  polite: number;
  pushback: number;
  activity: number[];
}

export interface AdapterScan {
  id: AgentId;
  label: string;
  source?: UsageSource;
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
  source?: SourceMode;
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

export interface SpendBucketUsd {
  input: number;
  output: number;
  cacheRead: number;
  cacheWrite: number;
  total: number;
}

export interface MonthlySpendPoint {
  month: number;
  sessions: number;
  tokens: number;
  totalUsd: number;
  byModelTop: [number, number, number];
  byKind: [number, number, number];
  topModel: string;
}

export interface SpendModel {
  name: string;
  tokens: number;
  pricedTokens: number;
  usd: number;
  cny: number;
  agents: string[];
  breakdown: SpendBucketUsd;
}

export interface SpendSummary {
  currency: "USD";
  exchangeRateCny: number;
  priceTableDate: string;
  totalUsd: number;
  totalCny: number;
  breakdown: SpendBucketUsd;
  cacheSavedUsd: number;
  withoutCacheUsd: number;
  pricedTokens: number;
  unpriced: {
    missingModelTokens: number;
    unlistedModelTokens: number;
    unsupportedCacheWriteTokens: number;
    unlistedModels: { name: string; tokens: number }[];
  };
  models: SpendModel[];
  categories: { key: "blue" | "pink" | "green"; label: string; usd: number; share: number }[];
  monthly: MonthlySpendPoint[];
  peakMonth: number | null;
  effectiveRatePer1MUsd: number;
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
    /** Magpie excludes these prompt tokens from its cache-hit denominator. */
    cacheUnknownTokens?: number;
    sessions: number;
    prompts: number;
    turns: number;
    estimatedCostUsd: number;
    cacheHitRate: number;
    booksSanti: number;
  };
  /** Model-price spend estimate. Omitted only for legacy fixtures. */
  spend?: SpendSummary;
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
