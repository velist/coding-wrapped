import type { LoyaltyBadge, Persona, WrappedReport } from "./types.js";
import { spanAside, streakAside } from "./receipt.js";

type ReportBase = Omit<WrappedReport, "loyalty" | "persona">;
type Dialogue = Pick<ReportBase["totals"], "prompts" | "turns">;
const compact = new Intl.NumberFormat("zh-CN", { notation: "compact", maximumFractionDigits: 2 });

export function pickLoyalty(report: Pick<ReportBase, "agentShares" | "topModels">): LoyaltyBadge {
  const top = report.agentShares[0];
  if (top && top.share >= 0.8) return { id: "loyalist", zh: "一站到底", en: "One Tool All Year" };
  if (report.agentShares.filter((agent) => agent.share >= 0.08).length >= 3) {
    return { id: "commander", zh: "多端调度", en: "Multi-Agent Operator" };
  }
  if (report.topModels.length >= 4) return { id: "wanderer", zh: "模型巡游", en: "Model Explorer" };
  return { id: "regular", zh: "稳定协作", en: "Steady Collaborator" };
}

function score(value: number, threshold: number, ceiling: number, base: number): number {
  if (!Number.isFinite(value) || value < threshold) return 0;
  const range = Math.max(0.000001, ceiling - threshold);
  return base + 30 * Math.min(1, (value - threshold) / range);
}

function fallbackPersona(report: ReportBase): Persona {
  const { sessions, tokens } = report.totals;
  const tally = `记录到 ${sessions} 场会话` + (tokens ? `、${compact.format(tokens)} Token` : "");
  if (!sessions) {
    return {
      id: "no-data", zh: "档案待启", en: "Dossier Pending",
      zhLine: `${report.year} 年还没有可核验的记录。运行 --diagnose 查看哪些来源没有读到。`,
      enLine: `No verifiable sessions were found for ${report.year}. Run --diagnose to inspect the sources.`,
    };
  }
  if (sessions <= 3) {
    return {
      id: "trial", zh: "初次握手", en: "First Handshake",
      zhLine: `${tally}。刚和 AI 搭上话，重头戏留给明年。`,
      enLine: `${sessions} recorded ${sessions === 1 ? "session" : "sessions"}. The handshake has begun.`,
    };
  }
  return {
    id: "steady", zh: "日常搭子", en: "Daily Collaborator",
    zhLine: `${tally}。没有极端标签，已经把 AI 用成了顺手的日常。`,
    enLine: `${sessions} sessions. AI has become part of the regular workflow.`,
  };
}

function persona(id: string, zh: string, en: string, zhLine: string, enLine: string): Persona {
  return { id, zh, en, zhLine, enLine };
}

export function pickPersona(report: ReportBase, paired: Dialogue = report.totals): Persona {
  const { tokens, cacheHitRate, cacheRead, sessions, input, output } = report.totals;
  if (!sessions) return fallbackPersona(report);
  if (sessions <= 3) return fallbackPersona(report);

  const activityTotal = report.hourly.reduce((sum, count) => sum + count, 0);
  const nightCount = report.hourly.reduce(
    (sum, count, hour) => sum + (hour >= 22 || hour < 6 ? count : 0), 0,
  );
  const nightShare = nightCount / Math.max(1, activityTotal);
  const dayCount = report.hourly.reduce((sum, count, hour) => sum + (hour >= 8 && hour < 20 ? count : 0), 0);
  const dayShare = dayCount / Math.max(1, activityTotal);
  const ratio = paired.prompts > 0 ? paired.turns / paired.prompts : 0;
  const known = Math.max(0, tokens - report.unattributedTokens);
  const topModel = report.topModels[0];
  const topModelShare = topModel && known > 0 ? topModel.tokens / known : 0;
  const complete = tokens > 0 && !report.tokenDataPartial;
  const io = input + output;
  const { politeCount: polite, pushbackCount: pushback, longestSession, longestStreakDays } = report;
  const candidates: { score: number; persona: Persona }[] = [];
  const add = (points: number, value: Persona) => {
    if (points > 0) candidates.push({ score: points, persona: value });
  };

  if (paired.prompts >= 80 && ratio >= 3.5) {
    add(score(ratio, 3.5, 8, 76), persona(
      "vibe-native", "赛博包工头", "Prompt Foreman",
      `你发 ${paired.prompts} 条消息，Agent 跑了 ${paired.turns} 轮，1 句撬动 ${ratio.toFixed(1)} 轮。你负责拍板，执行交给它。`,
      `${paired.prompts} prompts triggered ${paired.turns} agent turns, or ${ratio.toFixed(1)} turns per prompt. You call it, it runs.`,
    ));
  }

  if (sessions >= 4 && nightCount >= 20 && nightShare >= 0.25 && report.latestNight.at) {
    const nightPct = Math.round(nightShare * 100);
    const latest = `${report.latestNight.dateLabel} ${report.latestNight.timeLabel}`;
    add(score(nightShare, 0.25, 0.6, 78) + (report.latestNight.hour != null && report.latestNight.hour <= 5 ? 8 : 0), persona(
      "night-resident", "凌晨终端常驻", "After-Hours Resident",
      `夜间记录占 ${nightPct}%，最晚停在 ${latest}。天快亮了，终端还没有合上。`,
      `${nightPct}% of activity happened after hours, with the latest at ${latest}. The terminal stayed on until dawn.`,
    ));
  }

  if (sessions >= 20 && activityTotal >= 40 && nightShare <= 0.05 && dayShare >= 0.8) {
    add(score(dayShare, 0.8, 0.98, 72), persona(
      "daylight-coder", "朝九晚六清流", "Daylight Coder",
      `夜间记录只有 ${Math.round(nightShare * 100)}%，白天完成了 ${Math.round(dayShare * 100)}% 的协作。AI 再猛，也不拿睡眠换 Token。`,
      `Only ${Math.round(nightShare * 100)}% happened at night. ${Math.round(dayShare * 100)}% stayed in daylight hours.`,
    ));
  }

  if (pushback >= 15 && pushback / Math.max(1, polite) >= 1.3) {
    add(score(pushback / Math.max(1, polite), 1.3, 3, 78), persona(
      "final-say", "甲方本方", "Final Say",
      `较真词 ${pushback} 次，客气词 ${polite} 次。验收这关，AI 别想蒙混过去。`,
      `${pushback} fix phrases against ${polite} polite ones. Quality control had the final say.`,
    ));
  }

  if (polite >= 20 && polite / Math.max(1, pushback) >= 1.8) {
    add(score(polite / Math.max(1, pushback), 1.8, 4, 74), persona(
      "cyber-courtesy", "碳基礼貌代表", "Cyber Courtesy",
      `全年命中 ${polite} 次客气词，是较真词的 ${(polite / Math.max(1, pushback)).toFixed(1)} 倍。礼数给够，边界也说清。`,
      `${polite} polite phrases, ${(polite / Math.max(1, pushback)).toFixed(1)} times the fix phrases. Courtesy, with clear boundaries.`,
    ));
  }

  if (complete && tokens >= 50_000_000) {
    add(score(Math.log10(tokens / 50_000_000), 0, 1.3, 70), persona(
      "token-heavyweight", "算力重仓户", "Token Heavyweight",
      `全年消耗 ${compact.format(tokens)} Token，约等于把《三体》过了 ${report.totals.booksSanti} 遍。这已经不是试用，是长期持有。`,
      `${tokens.toLocaleString("en-US")} tokens, about ${report.totals.booksSanti} reads of The Three-Body Problem. This is a long position.`,
    ));
  }

  if (complete && tokens >= 5_000_000 && io > 0 && output >= 2_000_000 && output / io >= 0.25) {
    add(score(output / io, 0.25, 0.5, 72), persona(
      "output-engine", "输出狂魔", "Output Engine",
      `净输出 ${compact.format(output)} Token，占新鲜输入输出的 ${Math.round(output / io * 100)}%。不是让它读着玩，是真让它往外写。`,
      `${output.toLocaleString("en-US")} output tokens, ${Math.round(output / io * 100)}% of fresh input and output. You made it write.`,
    ));
  }

  if (complete && tokens >= 5_000_000 && cacheHitRate >= 0.85 && cacheRead >= tokens * 0.5) {
    add(score(cacheHitRate, 0.85, 0.97, 70), persona(
      "cache-architect", "缓存精算师", "Cache Architect",
      `缓存命中率 ${Math.round(cacheHitRate * 100)}%，${compact.format(cacheRead)} Token 直接复用上下文。这个项目已经聊到有自己的记忆。`,
      `A ${Math.round(cacheHitRate * 100)}% cache hit rate, with ${cacheRead.toLocaleString("en-US")} reused tokens. The context has a memory of its own.`,
    ));
  }

  const activeAgents = report.agentShares.filter((agent) => agent.share >= 0.08).length;
  if (activeAgents >= 3) {
    const top = report.favoriteAgent;
    add(score(activeAgents, 3, 5, 72), persona(
      "multi-agent-operator", "全栈工具人", "Multi-Agent Operator",
      `${activeAgents} 款主力 Coding Agent 都留下了战绩${top ? `，${top.name} 领跑 ${Math.round(top.share * 100)}%` : ""}。哪顺手切哪。`,
      `${activeAgents} coding agents each cleared the activity threshold${top ? `, led by ${top.name} at ${Math.round(top.share * 100)}%` : ""}. You use the right tool for the moment.`,
    ));
  }

  if (complete && known > 0 && report.unattributedTokens < tokens * 0.3 && sessions >= 15 && topModelShare >= 0.85) {
    add(score(topModelShare, 0.85, 1, 70), persona(
      "single-model-purist", "一模到底", "Single-Model Purist",
      `${topModel!.name} 独占已署名用量的 ${Math.round(topModelShare * 100)}%。模型圈天天上新，你只认这一颗大脑。`,
      `${topModel!.name} owns ${Math.round(topModelShare * 100)}% of attributed usage. New models arrived, and you stayed put.`,
    ));
  }

  if (complete && known > 0 && report.unattributedTokens < tokens * 0.3 && report.topModels.length >= 4 && topModelShare <= 0.45) {
    add(score(report.topModels.length, 4, 8, 72), persona(
      "model-balancer", "模型端水官", "Model Balancer",
      `全年调用 ${report.topModels.length} 款模型，第一名 ${topModel!.name} 也只占 ${Math.round(topModelShare * 100)}%。算力分配相当民主。`,
      `${report.topModels.length} models in rotation. Even ${topModel!.name} took only ${Math.round(topModelShare * 100)}%. A democratic allocation.`,
    ));
  }

  if (longestSession && longestSession.turns >= 30 && longestSession.minutes >= 120) {
    add(score(longestSession.minutes, 120, 360, 68), persona(
      "marathon", "长线马拉松", "Marathon Session",
      `最长一场连跑 ${longestSession.turns} 轮，首尾跨了 ${Math.floor(longestSession.minutes / 60)} 小时${longestSession.minutes % 60 ? ` ${longestSession.minutes % 60} 分` : ""}。${spanAside(longestSession.minutes, "zh")}`,
      `${longestSession.turns} turns across ${longestSession.minutes} minutes. ${spanAside(longestSession.minutes, "en")}`,
    ));
  }

  if (longestStreakDays >= 14) {
    add(score(longestStreakDays, 14, 60, 56), persona(
      "streak", "全勤不断电", "Streak Keeper",
      `最长连续 ${longestStreakDays} 天每天都有记录。比年初立的 Flag 活得久多了。`,
      `${longestStreakDays} consecutive days with activity. It outlived the New Year’s resolution.`,
    ));
  }

  if (complete && sessions >= 10 && sessions <= 120 && tokens / sessions >= 500_000) {
    add(score(tokens / sessions, 500_000, 2_500_000, 69), persona(
      "heavyweight-sessions", "重炮单场手", "Heavyweight Sessions",
      `全年只开了 ${sessions} 场，但场均 ${compact.format(Math.round(tokens / sessions))} Token。平时不出手，一开就是大工程。`,
      `${sessions} sessions at an average of ${Math.round(tokens / sessions).toLocaleString("en-US")} tokens. Quiet until the big job arrives.`,
    ));
  }

  if (!candidates.length) return fallbackPersona(report);
  candidates.sort((a, b) => b.score - a.score || a.persona.id.localeCompare(b.persona.id));
  const [primary, ...rest] = candidates;
  return { ...primary.persona, also: rest.slice(0, 2).map(({ persona: value }) => value) };
}

export function finishReport(report: ReportBase, paired: Dialogue = report.totals): WrappedReport {
  return {
    ...report,
    loyalty: pickLoyalty(report),
    persona: pickPersona(report, paired),
    pairedDialogue: { prompts: paired.prompts, turns: paired.turns },
  };
}
