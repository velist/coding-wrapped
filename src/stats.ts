import { estimateCostUsd, prettyModel } from "./pricing.js";
import { finishReport } from "./persona.js";
import type { AdapterScan, NamedShare, SessionRecord, WrappedReport } from "./types.js";
import { AGENT_LABELS } from "./types.js";
import { formatHm, formatMd, isoDate, localDateKey, tokenTotal, weekLabel } from "./util/time.js";

const SANTI_TOKENS = 803_000;

function sourceRank(session: SessionRecord): number {
  if (session.source === "cc-switch") return 2;
  if (session.source === "magpie") return 1;
  return 3;
}

function mergeExternalUsage(native: SessionRecord, external: SessionRecord) {
  if (tokenTotal(native.tokens) > 0 || tokenTotal(external.tokens) <= 0) return;
  native.tokens = { ...external.tokens };
  if (external.modelUsage) {
    native.modelUsage = new Map(
      [...external.modelUsage.entries()].map(([model, tokens]) => [model, { ...tokens }]),
    );
  }
  if (!native.model) native.model = external.model;
  native.turns = Math.max(native.turns, external.turns);
  native.startedAt = Math.min(native.startedAt || external.startedAt, external.startedAt || native.startedAt);
  native.endedAt = Math.max(native.endedAt, external.endedAt);
  native.activity = [...new Set([...native.activity, ...external.activity])].sort((a, b) => a - b);
  native.requestIds = [...new Set([...(native.requestIds ?? []), ...(external.requestIds ?? [])])];
}

/**
 * Native transcripts, Magpie, and CC Switch can describe the same conversation.
 * Session ids let us retain the transcript with prompt-level detail while using an
 * external usage record when the native transcript has no token counters.
 */
export function dedupeSessions(sessions: SessionRecord[]): SessionRecord[] {
  const native = sessions.filter((session) => sourceRank(session) === 3);
  const external = sessions.filter((session) => sourceRank(session) < 3);
  const nativeByKey = new Map<string, SessionRecord[]>();
  const externalByKey = new Map<string, SessionRecord[]>();
  const result = [...native];
  const nativeRequestIds = new Set(
    native.flatMap((session) => (session.requestIds ?? []).map((id) => `${session.agent}:${id}`)),
  );
  const keptExternalRequestIds = new Set<string>();

  for (const session of native) {
    const key = session.sessionKey.trim();
    if (!key) continue;
    const groupKey = `${session.agent}:${key}`;
    const group = nativeByKey.get(groupKey) ?? [];
    group.push(session);
    nativeByKey.set(groupKey, group);
  }
  for (const session of external) {
    const key = session.sessionKey.trim();
    if (!key) {
      result.push(session);
      continue;
    }
    const groupKey = `${session.agent}:${key}`;
    const group = externalByKey.get(groupKey) ?? [];
    group.push(session);
    externalByKey.set(groupKey, group);
  }

  const externalGroups = [...externalByKey.entries()].sort(([, a], [, b]) =>
    sourceRank(b[0]) - sourceRank(a[0]) || tokenTotal(b[0].tokens) - tokenTotal(a[0].tokens),
  );
  for (const [key, group] of externalGroups) {
    group.sort((a, b) => sourceRank(b) - sourceRank(a) || tokenTotal(b.tokens) - tokenTotal(a.tokens));
    const nativeGroup = nativeByKey.get(key);
    if (nativeGroup?.length) {
      if (!nativeGroup.some((session) => tokenTotal(session.tokens) > 0)) {
        const target = [...nativeGroup].sort((a, b) => b.prompts - a.prompts || b.turns - a.turns)[0];
        mergeExternalUsage(target, group[0]);
      }
      continue;
    }
    const preferred = group[0];
    const requestKeys = (preferred.requestIds ?? []).map((id) => `${preferred.agent}:${id}`);
    if (requestKeys.length && requestKeys.some((id) => nativeRequestIds.has(id) || keptExternalRequestIds.has(id))) continue;
    result.push(preferred);
    requestKeys.forEach((id) => keptExternalRequestIds.add(id));
  }
  return result;
}

function nightScore(ms: number): number | null {
  const hour = new Date(ms).getHours();
  if (hour <= 5) return hour * 60 + new Date(ms).getMinutes() + 24 * 60;
  if (hour >= 22) return hour * 60 + new Date(ms).getMinutes();
  return null;
}

export function buildReport(
  scans: AdapterScan[],
  year: number,
  demo = false,
): WrappedReport {
  const sessions = dedupeSessions(scans.flatMap((scan) => scan.sessions));
  const hourly = Array.from({ length: 24 }, () => 0);
  const dayTokens = new Map<string, { tokens: number; sessions: number }>();
  const weekTokens = new Map<string, number>();
  const agentMap = new Map<string, { tokens: number; sessions: number }>();
  const modelMap = new Map<string, { tokens: number; agents: Set<string> }>();

  let input = 0;
  let output = 0;
  let cacheRead = 0;
  let cacheWrite = 0;
  let prompts = 0;
  let turns = 0;
  let polite = 0;
  let pushback = 0;
  let cost = 0;
  let latestNightMs: number | null = null;
  let latestNightScore = -1;
  const paired = { prompts: 0, turns: 0 };
  let longest: { turns: number; minutes: number } | null = null;
  let coverageStart: number | null = null;
  let coverageEnd: number | null = null;

  for (const scan of scans) {
    if (scan.coverageStart != null) {
      coverageStart = coverageStart == null ? scan.coverageStart : Math.min(coverageStart, scan.coverageStart);
    }
    if (scan.coverageEnd != null) {
      coverageEnd = coverageEnd == null ? scan.coverageEnd : Math.max(coverageEnd, scan.coverageEnd);
    }
  }

  for (const session of sessions) {
    const tokens = tokenTotal(session.tokens);
    input += session.tokens.input;
    output += session.tokens.output;
    cacheRead += session.tokens.cacheRead;
    cacheWrite += session.tokens.cacheWrite;
    prompts += session.prompts;
    turns += session.turns;
    // Some sources retain only usage or only prompt history. Neither can establish a ratio.
    if (session.prompts && session.turns) {
      paired.prompts += session.prompts;
      paired.turns += session.turns;
    }
    polite += session.polite;
    pushback += session.pushback;
    const usage = session.modelUsage ?? new Map([[session.model, session.tokens]]);
    for (const [model, bucket] of usage) {
      cost += estimateCostUsd(model, bucket);
      const name = prettyModel(model);
      const count = tokenTotal(bucket);
      if (!name || count <= 0) continue;
      const entry = modelMap.get(name) ?? { tokens: 0, agents: new Set<string>() };
      entry.tokens += count;
      entry.agents.add(AGENT_LABELS[session.agent]);
      modelMap.set(name, entry);
    }

    const agent = agentMap.get(session.agent) ?? { tokens: 0, sessions: 0 };
    agent.tokens += tokens;
    agent.sessions += 1;
    agentMap.set(session.agent, agent);

    const stamps = session.activity.length ? session.activity : [session.startedAt].filter(Boolean);
    for (const ms of stamps) {
      if (!ms) continue;
      hourly[new Date(ms).getHours()] += 1;
      const day = localDateKey(ms);
      const bucket = dayTokens.get(day) ?? { tokens: 0, sessions: 0 };
      bucket.tokens += tokens / Math.max(1, stamps.length);
      dayTokens.set(day, bucket);
      weekTokens.set(weekLabel(ms), (weekTokens.get(weekLabel(ms)) ?? 0) + tokens / Math.max(1, stamps.length));
      const score = nightScore(ms);
      if (score != null && score > latestNightScore) {
        latestNightScore = score;
        latestNightMs = ms;
      }
      coverageStart = coverageStart == null ? ms : Math.min(coverageStart, ms);
      coverageEnd = coverageEnd == null ? ms : Math.max(coverageEnd, ms);
    }
    const day = localDateKey(session.startedAt || session.endedAt);
    const bucket = dayTokens.get(day);
    if (bucket) bucket.sessions += 1;

    const minutes = Math.max(0, Math.round((session.endedAt - session.startedAt) / 60000));
    if (!longest || minutes > longest.minutes || (minutes === longest.minutes && session.turns > longest.turns)) {
      longest = { turns: session.turns, minutes };
    }
  }

  const totalTokens = input + output + cacheRead + cacheWrite;
  const agentShares: NamedShare[] = [...agentMap.entries()]
    .map(([id, value]) => ({
      id,
      name: AGENT_LABELS[id as keyof typeof AGENT_LABELS] ?? id,
      tokens: value.tokens,
      sessions: value.sessions,
      share: totalTokens > 0 ? value.tokens / totalTokens : value.sessions / Math.max(1, sessions.length),
    }))
    .sort((a, b) => b.tokens - a.tokens || b.sessions - a.sessions);

  const modelTotal = [...modelMap.values()].reduce((sum, entry) => sum + entry.tokens, 0);
  const topModels = [...modelMap.entries()]
    .map(([name, { tokens, agents }]) => ({
      name, tokens, share: totalTokens ? tokens / totalTokens : 0, agents: [...agents],
    }))
    .sort((a, b) => b.tokens - a.tokens);

  const days = [...dayTokens.keys()].sort();
  let streak = 0;
  let bestStreak = 0;
  let prev: string | null = null;
  for (const day of days) {
    if (prev) {
      const gap = (Date.parse(day) - Date.parse(prev)) / 86400000;
      streak = gap === 1 ? streak + 1 : 1;
    } else streak = 1;
    bestStreak = Math.max(bestStreak, streak);
    prev = day;
  }

  let busiestDay: WrappedReport["busiestDay"] = null;
  for (const [date, value] of dayTokens) {
    if (!busiestDay || value.tokens > busiestDay.tokens) {
      busiestDay = { date, tokens: Math.round(value.tokens), sessions: value.sessions };
    }
  }
  let busiestWeek: WrappedReport["busiestWeek"] = null;
  for (const [label, tokens] of weekTokens) {
    if (!busiestWeek || tokens > busiestWeek.tokens) busiestWeek = { label, tokens: Math.round(tokens) };
  }

  const cacheDenom = input + cacheRead + cacheWrite;
  const cacheHitRate = cacheDenom > 0 ? cacheRead / cacheDenom : 0;
  const detected = [...new Set(sessions.map((session) => session.agent))]
    .map((id) => ({ id, label: AGENT_LABELS[id] }));

  const claudePartial = scans.some((scan) => scan.warnings.includes("claude-coverage-partial"));
  const tokenDataPartial = sessions.some((session) => !tokenTotal(session.tokens)) ||
    scans.some((scan) => scan.warnings.some((warning) => warning !== "claude-coverage-partial"));

  return finishReport({
    year,
    demo,
    generatedAt: new Date().toISOString(),
    coverageStart: coverageStart ? isoDate(coverageStart) : null,
    coverageEnd: coverageEnd ? isoDate(coverageEnd) : null,
    coverageNoteZh: claudePartial
      ? "Claude Code 默认只保留约 30 天会话，覆盖区间以本地仍在的记录为准。"
      : "覆盖区间来自本机仍保存的会话记录。",
    coverageNoteEn: claudePartial
      ? "Claude Code keeps about 30 days of transcripts by default. Coverage follows whatever is still on disk."
      : "Coverage comes from the session logs still stored on this machine.",
    agentsDetected: detected,
    totals: {
      tokens: totalTokens,
      input,
      output,
      cacheRead,
      cacheWrite,
      sessions: sessions.length,
      prompts,
      turns,
      estimatedCostUsd: Math.round(cost * 100) / 100,
      cacheHitRate,
      booksSanti: Math.round(totalTokens / SANTI_TOKENS),
    },
    favoriteAgent: agentShares[0] ?? null,
    favoriteModel: topModels[0]?.name ?? "—",
    latestNight: {
      at: latestNightMs ? new Date(latestNightMs).toISOString() : null,
      dateLabel: latestNightMs ? formatMd(latestNightMs) : "—",
      timeLabel: latestNightMs ? formatHm(latestNightMs) : "—",
      hour: latestNightMs != null ? new Date(latestNightMs).getHours() : null,
    },
    agentShares,
    topModels,
    unattributedTokens: Math.max(0, totalTokens - modelTotal),
    hourly,
    longestStreakDays: bestStreak,
    busiestDay,
    busiestWeek,
    politeCount: polite,
    pushbackCount: pushback,
    avgTurnsPerSession: sessions.length ? Math.round((turns / sessions.length) * 10) / 10 : 0,
    longestSession: longest,
    tokenDataPartial,
  }, paired);
}

export function summarizeSessions(sessions: SessionRecord[]): number {
  return sessions.reduce((sum, session) => sum + tokenTotal(session.tokens), 0);
}
