import { estimateCostBreakdownUsd, PRICE_TABLE_DATE, priceFor, prettyModel, USD_TO_CNY } from "./pricing.js";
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
  if (external.cacheUnknownTokens != null) native.cacheUnknownTokens = external.cacheUnknownTokens;
  if (external.cacheUnknownCalls != null) native.cacheUnknownCalls = external.cacheUnknownCalls;
  native.turns = Math.max(native.turns, external.turns);
  native.startedAt = Math.min(native.startedAt || external.startedAt, external.startedAt || native.startedAt);
  native.endedAt = Math.max(native.endedAt, external.endedAt);
  native.activity = [...new Set([...native.activity, ...external.activity])].sort((a, b) => a - b);
  native.requestIds = [...new Set([...(native.requestIds ?? []), ...(external.requestIds ?? [])])];
}

function mirrorModelKey(model: string): string {
  return model.trim().toLowerCase().split("/").pop() ?? "";
}

function sessionModelTotals(session: SessionRecord): Map<string, number> {
  const entries = session.modelUsage && session.modelUsage.size
    ? [...session.modelUsage.entries()]
    : [[session.model, session.tokens] as [string, SessionRecord["tokens"]]];
  const totals = new Map<string, number>();
  for (const [model, tokens] of entries) {
    const key = mirrorModelKey(model);
    if (!key) continue;
    totals.set(key, (totals.get(key) ?? 0) + tokenTotal(tokens));
  }
  return totals;
}

/**
 * A native transcript can be mirrored by Magpie request rows or by CC
 * Switch's daily session rollups. When the complete Agent/model total agrees
 * within a tiny rounding margin, the native transcript is the preferred copy.
 * Mixed-model or partly unattributed sessions stay untouched.
 */
function dropExactNativeMirrors(native: SessionRecord[], external: SessionRecord[]): SessionRecord[] {
  const nativeTotals = new Map<string, number>();
  for (const session of native) {
    for (const [model, tokens] of sessionModelTotals(session)) {
      const key = `${session.agent}\u001f${model}`;
      nativeTotals.set(key, (nativeTotals.get(key) ?? 0) + tokens);
    }
  }

  const candidates = external.filter((session) => {
    if (session.source === "cc-switch") {
      const events = session.usageEvents;
      if (!events?.length || !events.every((event) => event.rollup)) return false;
    } else if (session.source !== "magpie") {
      return false;
    }
    const modelTotals = sessionModelTotals(session);
    return modelTotals.size === 1 && tokenTotal(session.tokens) === [...modelTotals.values()][0];
  });
  const grouped = new Map<string, { sessions: SessionRecord[]; tokens: number }>();
  for (const session of candidates) {
    const [model, tokens] = [...sessionModelTotals(session).entries()][0];
    const key = `${session.agent}\u001f${model}`;
    const group = grouped.get(key) ?? { sessions: [], tokens: 0 };
    group.sessions.push(session);
    group.tokens += tokens;
    grouped.set(key, group);
  }
  const dropped = new Set<SessionRecord>();
  for (const [key, group] of grouped) {
    const nativeTokens = nativeTotals.get(key) ?? 0;
    if (!nativeTokens) continue;
    const tolerance = Math.max(1_000, nativeTokens * 0.001);
    if (Math.abs(group.tokens - nativeTokens) <= tolerance) {
      group.sessions.forEach((session) => dropped.add(session));
    }
  }
  return external.filter((session) => !dropped.has(session));
}

/**
 * Native transcripts, Magpie, and CC Switch can describe the same conversation.
 * Session ids let us retain the transcript with prompt-level detail while using an
 * external usage record when the native transcript has no token counters.
 */
export function dedupeSessions(sessions: SessionRecord[]): SessionRecord[] {
  const native = sessions.filter((session) => sourceRank(session) === 3);
  const external = dropExactNativeMirrors(native, sessions.filter((session) => sourceRank(session) < 3));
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
  const spendBreakdown = { input: 0, output: 0, cacheRead: 0, cacheWrite: 0, total: 0 };
  const spendModels = new Map<string, {
    tokens: number;
    pricedTokens: number;
    usd: number;
    breakdown: { input: number; output: number; cacheRead: number; cacheWrite: number; total: number };
    agents: Set<string>;
  }>();
  const unlistedModels = new Map<string, number>();
  const monthlyRaw = Array.from({ length: 12 }, () => ({
    sessions: 0,
    tokens: 0,
    modelUsd: new Map<string, number>(),
    byKind: [0, 0, 0] as [number, number, number],
  }));

  let missingModelTokens = 0;
  let unsupportedCacheWriteTokens = 0;
  let cacheSavedUsd = 0;
  let pricedTokens = 0;
  let input = 0;
  let output = 0;
  let cacheRead = 0;
  let cacheWrite = 0;
  let cacheUnknownTokens = 0;
  let prompts = 0;
  let turns = 0;
  let polite = 0;
  let pushback = 0;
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
    cacheUnknownTokens += session.cacheUnknownTokens ?? 0;
    prompts += session.prompts;
    turns += session.turns;
    // Some sources retain only usage or only prompt history. Neither can establish a ratio.
    if (session.prompts && session.turns) {
      paired.prompts += session.prompts;
      paired.turns += session.turns;
    }
    polite += session.polite;
    pushback += session.pushback;

    const monthMs = session.startedAt || session.activity[0] || session.endedAt;
    const month = monthMs && new Date(monthMs).getFullYear() === year ? new Date(monthMs).getMonth() : -1;
    const monthPoint = month >= 0 && month < 12 ? monthlyRaw[month] : null;
    if (monthPoint) {
      monthPoint.sessions += 1;
      monthPoint.tokens += tokens;
    }

    const usage = session.modelUsage && session.modelUsage.size
      ? [...session.modelUsage.entries()]
      : [[session.model, session.tokens] as [string, typeof session.tokens]];
    const usageTokenTotal = usage.reduce((sum, [, bucket]) => sum + tokenTotal(bucket), 0);
    for (const [model, bucket] of usage) {
      const count = tokenTotal(bucket);
      if (count <= 0) continue;
      const name = prettyModel(model);
      if (!name) {
        missingModelTokens += count;
      } else {
        const entry = modelMap.get(name) ?? { tokens: 0, agents: new Set<string>() };
        entry.tokens += count;
        entry.agents.add(AGENT_LABELS[session.agent]);
        modelMap.set(name, entry);
      }

      const price = priceFor(model);
      if (!name || !price) {
        if (name) unlistedModels.set(name, (unlistedModels.get(name) ?? 0) + count);
        continue;
      }
      const breakdown = estimateCostBreakdownUsd(model, bucket);
      spendBreakdown.input += breakdown.input;
      spendBreakdown.output += breakdown.output;
      spendBreakdown.cacheRead += breakdown.cacheRead;
      spendBreakdown.cacheWrite += breakdown.cacheWrite;
      spendBreakdown.total += breakdown.total;
      cacheSavedUsd += breakdown.cacheSaved;
      unsupportedCacheWriteTokens += breakdown.unsupportedCacheWriteTokens;
      pricedTokens += count - breakdown.unsupportedCacheWriteTokens;
      const spend = spendModels.get(name) ?? {
        tokens: 0,
        pricedTokens: 0,
        usd: 0,
        breakdown: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0, total: 0 },
        agents: new Set<string>(),
      };
      spend.tokens += count;
      spend.pricedTokens += count - breakdown.unsupportedCacheWriteTokens;
      spend.usd += breakdown.total;
      spend.breakdown.input += breakdown.input;
      spend.breakdown.output += breakdown.output;
      spend.breakdown.cacheRead += breakdown.cacheRead;
      spend.breakdown.cacheWrite += breakdown.cacheWrite;
      spend.breakdown.total += breakdown.total;
      spend.agents.add(AGENT_LABELS[session.agent]);
      spendModels.set(name, spend);
      if (monthPoint) {
        monthPoint.modelUsd.set(name, (monthPoint.modelUsd.get(name) ?? 0) + breakdown.total);
        monthPoint.byKind[0] += breakdown.output;
        monthPoint.byKind[1] += breakdown.input;
        monthPoint.byKind[2] += breakdown.cacheRead + breakdown.cacheWrite;
      }
    }
    // Some collectors report only the named portion of a session. Preserve the
    // remainder as unattributed instead of quietly dropping it from pricing.
    if (tokens > usageTokenTotal) missingModelTokens += tokens - usageTokenTotal;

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

  const pricedModelList = [...spendModels.entries()]
    .map(([name, value]) => ({
      name,
      tokens: value.tokens,
      pricedTokens: value.pricedTokens,
      usd: value.usd,
      cny: value.usd * USD_TO_CNY,
      agents: [...value.agents],
      breakdown: value.breakdown,
    }))
    .sort((a, b) => b.usd - a.usd || b.tokens - a.tokens);
  const topSpendNames = pricedModelList.slice(0, 2).map((model) => model.name);
  const monthly = monthlyRaw.map((point, index) => {
    const top1 = point.modelUsd.get(topSpendNames[0] ?? "") ?? 0;
    const top2 = point.modelUsd.get(topSpendNames[1] ?? "") ?? 0;
    const other = [...point.modelUsd.entries()]
      .filter(([name]) => name !== topSpendNames[0] && name !== topSpendNames[1])
      .reduce((sum, [, usd]) => sum + usd, 0);
    const topModel = [...point.modelUsd.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? "";
    return {
      month: index + 1,
      sessions: point.sessions,
      tokens: Math.round(point.tokens),
      totalUsd: roundCents(top1 + top2 + other),
      byModelTop: [roundCents(top1), roundCents(top2), roundCents(other)] as [number, number, number],
      byKind: [roundCents(point.byKind[0]), roundCents(point.byKind[1]), roundCents(point.byKind[2])] as [number, number, number],
      topModel,
    };
  });
  const categoryBase: { key: "blue" | "pink" | "green"; label: string; usd: number }[] = [
    pricedModelList[0] && { key: "blue" as const, label: pricedModelList[0].name, usd: pricedModelList[0].usd },
    pricedModelList[1] && { key: "pink" as const, label: pricedModelList[1].name, usd: pricedModelList[1].usd },
    pricedModelList.length > 2 && {
      key: "green" as const,
      label: pricedModelList.length === 3 ? pricedModelList[2].name : "其他已定价模型",
      usd: pricedModelList.slice(2).reduce((sum, model) => sum + model.usd, 0),
    },
  ].filter((item): item is { key: "blue" | "pink" | "green"; label: string; usd: number } => Boolean(item));
  const categories = categoryBase.map((item) => ({ ...item, share: spendBreakdown.total ? item.usd / spendBreakdown.total : 0 }));
  const peak = monthly.reduce((best, point) => point.totalUsd > (monthly[best]?.totalUsd ?? 0) ? point.month - 1 : best, -1);
  const spend = {
    currency: "USD" as const,
    exchangeRateCny: USD_TO_CNY,
    priceTableDate: PRICE_TABLE_DATE,
    totalUsd: roundCents(spendBreakdown.total),
    totalCny: roundCents(spendBreakdown.total * USD_TO_CNY),
    breakdown: {
      input: roundCents(spendBreakdown.input),
      output: roundCents(spendBreakdown.output),
      cacheRead: roundCents(spendBreakdown.cacheRead),
      cacheWrite: roundCents(spendBreakdown.cacheWrite),
      total: roundCents(spendBreakdown.total),
    },
    cacheSavedUsd: roundCents(cacheSavedUsd),
    withoutCacheUsd: roundCents(spendBreakdown.total + cacheSavedUsd),
    pricedTokens,
    unpriced: {
      missingModelTokens,
      unlistedModelTokens: [...unlistedModels.values()].reduce((sum, value) => sum + value, 0),
      unsupportedCacheWriteTokens,
      unlistedModels: [...unlistedModels.entries()].map(([name, tokens]) => ({ name, tokens })),
    },
    models: pricedModelList.map((model) => ({
      ...model,
      usd: roundCents(model.usd),
      cny: roundCents(model.cny),
      breakdown: {
        input: roundCents(model.breakdown.input),
        output: roundCents(model.breakdown.output),
        cacheRead: roundCents(model.breakdown.cacheRead),
        cacheWrite: roundCents(model.breakdown.cacheWrite),
        total: roundCents(model.breakdown.total),
      },
    })),
    categories,
    monthly,
    peakMonth: peak >= 0 && monthly[peak].totalUsd > 0 ? peak + 1 : null,
    effectiveRatePer1MUsd: pricedTokens ? spendBreakdown.total / pricedTokens * 1_000_000 : 0,
  };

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

  const cacheDenom = input + cacheRead + cacheWrite - cacheUnknownTokens;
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
      cacheUnknownTokens,
      sessions: sessions.length,
      prompts,
      turns,
      estimatedCostUsd: spend.totalUsd,
      cacheHitRate,
      booksSanti: Math.round(totalTokens / SANTI_TOKENS),
    },
    spend,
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

function roundCents(n: number): number {
  return Math.round(n * 100) / 100;
}

export function summarizeSessions(sessions: SessionRecord[]): number {
  return sessions.reduce((sum, session) => sum + tokenTotal(session.tokens), 0);
}
