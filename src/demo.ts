import type { WrappedReport } from "./types.js";
import { finishReport } from "./persona.js";

const DEMO_SPEND = {
  currency: "USD" as const,
  exchangeRateCny: 7.25,
  priceTableDate: "2026-12",
  totalUsd: 489.25,
  totalCny: 3547.06,
  breakdown: { input: 170.5, output: 264.5, cacheRead: 28.5, cacheWrite: 25.75, total: 489.25 },
  cacheSavedUsd: 256.5,
  withoutCacheUsd: 745.75,
  pricedTokens: 129_200_000,
  unpriced: {
    missingModelTokens: 19_400_000,
    unlistedModelTokens: 0,
    unsupportedCacheWriteTokens: 0,
    unlistedModels: [],
  },
  models: [
    {
      name: "Claude Opus 4.5", tokens: 79_400_000, pricedTokens: 79_400_000, usd: 367.75, cny: 2666.19, agents: ["Claude Code"],
      breakdown: { input: 125, output: 200, cacheRead: 21.5, cacheWrite: 21.25, total: 367.75 },
    },
    {
      name: "Claude Sonnet 4.5", tokens: 31_200_000, pricedTokens: 31_200_000, usd: 77.25, cny: 559.56, agents: ["Claude Code", "Cursor"],
      breakdown: { input: 30, output: 37.5, cacheRead: 5.25, cacheWrite: 4.5, total: 77.25 },
    },
    {
      name: "GPT-5.4", tokens: 18_600_000, pricedTokens: 18_600_000, usd: 44.25, cny: 320.81, agents: ["Codex CLI", "Cursor"],
      breakdown: { input: 15.5, output: 27, cacheRead: 1.75, cacheWrite: 0, total: 44.25 },
    },
  ],
  categories: [
    { key: "blue" as const, label: "Claude Opus 4.5", usd: 367.75, share: 0.7514 },
    { key: "pink" as const, label: "Claude Sonnet 4.5", usd: 77.25, share: 0.1579 },
    { key: "green" as const, label: "GPT-5.4", usd: 44.25, share: 0.0904 },
  ],
  monthly: [
    [3.5, 2, 0.8, 0.7], [7, 3.2, 2.2, 1.6], [9, 4.4, 3.1, 1.5], [13, 6.5, 4.2, 2.3],
    [30, 14, 10, 6], [24, 11, 7.5, 5.5], [51, 23, 17, 11], [59, 27, 18, 14],
    [57, 26, 18, 13], [124, 55, 43, 26], [79, 32, 28, 19], [32.75, 14.75, 11, 7],
  ].map(([total, blue, pink, green], index) => ({
    month: index + 1,
    sessions: [8, 12, 16, 20, 32, 26, 48, 61, 55, 75, 40, 19][index],
    tokens: [2_100_000, 3_200_000, 4_400_000, 6_500_000, 12_800_000, 9_800_000, 17_600_000, 22_700_000, 19_400_000, 31_800_000, 11_500_000, 6_800_000][index],
    totalUsd: total,
    byModelTop: [blue, pink, green] as [number, number, number],
    byKind: [+(total * .52).toFixed(2), +(total * .35).toFixed(2), +(total * .13).toFixed(2)] as [number, number, number],
    topModel: index === 9 ? "Claude Opus 4.5" : index % 3 === 0 ? "Claude Sonnet 4.5" : "Claude Opus 4.5",
  })),
  peakMonth: 10,
  effectiveRatePer1MUsd: 3.789,
};


export function demoReport(year = 2026): WrappedReport {
  return finishReport({
    year,
    demo: true,
    generatedAt: new Date().toISOString(),
    coverageStart: `${year}-01-06`,
    coverageEnd: `${year}-12-18`,
    coverageNoteZh: "示例数据覆盖全年节奏，方便预览全部 9 页和海报导出。",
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
      estimatedCostUsd: DEMO_SPEND.totalUsd,
      cacheHitRate: 0.636,
      booksSanti: 185,
    },
    spend: DEMO_SPEND,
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
    hourly: [38, 39, 31, 44, 0, 0, 4, 6, 11, 16, 21, 19, 14, 17, 20, 18, 16, 15, 19, 24, 29, 33, 27, 21],
    longestStreakDays: 19,
    busiestDay: { date: `${year}-08-14`, tokens: 3_420_000, sessions: 11 },
    busiestWeek: { label: `${year}-W33`, tokens: 12_800_000 },
    politeCount: 127,
    pushbackCount: 89,
    avgTurnsPerSession: 23.6,
    longestSession: { turns: 86, minutes: 214 },
    tokenDataPartial: false,
  });
}
