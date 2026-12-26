import type { WrappedReport } from "./types.js";
import { PERSONAS } from "./persona.js";

export function demoReport(year = 2026): WrappedReport {
  const persona = PERSONAS.find((p) => p.id === "night-foreman")!;
  return {
    year,
    demo: true,
    generatedAt: new Date().toISOString(),
    coverageStart: `${year}-01-06`,
    coverageEnd: `${year}-12-18`,
    coverageNoteZh: "示例数据覆盖全年节奏，方便预览全部 8 页和海报导出。",
    coverageNoteEn: "Demo data spans a full-year rhythm so every page and the poster can be previewed.",
    agentsDetected: [
      { id: "claude-code", label: "Claude Code" },
      { id: "cursor", label: "Cursor" },
      { id: "codex", label: "Codex CLI" },
      { id: "gemini", label: "Gemini CLI" },
    ],
    totals: {
      tokens: 148_600_000,
      input: 41_200_000,
      output: 12_800_000,
      cacheRead: 86_400_000,
      cacheWrite: 8_200_000,
      sessions: 412,
      prompts: 2860,
      turns: 9740,
      estimatedCostUsd: 1240,
      cacheHitRate: 0.636,
      booksSanti: 185,
    },
    favoriteAgent: {
      id: "claude-code",
      name: "Claude Code",
      tokens: 101_048_000,
      sessions: 248,
      share: 0.68,
    },
    favoriteModel: "Claude Opus 4.5",
    latestNight: {
      at: `${year}-08-14T03:47:00`,
      dateLabel: "08.14",
      timeLabel: "03:47",
      hour: 3,
    },
    agentShares: [
      { id: "claude-code", name: "Claude Code", tokens: 101_048_000, sessions: 248, share: 0.68 },
      { id: "cursor", name: "Cursor", tokens: 22_290_000, sessions: 86, share: 0.15 },
      { id: "codex", name: "Codex CLI", tokens: 16_346_000, sessions: 51, share: 0.11 },
      { id: "gemini", name: "Gemini CLI", tokens: 8_916_000, sessions: 27, share: 0.06 },
    ],
    topModels: [
      { name: "Claude Opus 4.5", tokens: 79_400_000, share: 0.53, agents: ["Claude Code"] },
      { name: "Claude Sonnet 4.5", tokens: 31_200_000, share: 0.21, agents: ["Claude Code", "Cursor"] },
      { name: "GPT-5.4", tokens: 18_600_000, share: 0.13, agents: ["Codex CLI", "Cursor"] },
    ],
    unattributedTokens: 19_400_000,
    loyalty: { id: "loyalist", zh: "原教旨主义者", en: "Ride-or-Die Loyalist" },
    hourly: [18, 22, 31, 44, 28, 9, 4, 6, 11, 16, 21, 19, 14, 17, 20, 18, 16, 15, 19, 24, 29, 33, 27, 21],
    longestStreakDays: 19,
    busiestDay: { date: `${year}-08-14`, tokens: 3_420_000, sessions: 11 },
    busiestWeek: { label: `${year}-W33`, tokens: 12_800_000 },
    politeCount: 127,
    pushbackCount: 89,
    avgTurnsPerSession: 23.6,
    longestSession: { turns: 86, minutes: 214 },
    persona,
    tokenDataPartial: false,
  };
}
