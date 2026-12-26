import type { LoyaltyBadge, Persona, WrappedReport } from "./types.js";

export const PERSONAS: Persona[] = [
  {
    id: "night-foreman",
    zh: "凌晨三点的赛博包工头",
    en: "3 A.M. Cyber Foreman",
    zhLine: "「白天开会摸鱼，凌晨和 Agent 一起创造奇迹。」",
    enLine: "Meetings by day. Shipping with the agent after the world logs off.",
  },
  {
    id: "token-creator",
    zh: "千万 Token 造物主",
    en: "Ten-Million Token Maker",
    zhLine: "「别人刷短视频，你在给上下文续费。」",
    enLine: "Other people doomscroll. You keep the context window on payroll.",
  },
  {
    id: "cache-master",
    zh: "上下文省钱大师",
    en: "Context Bargain Hunter",
    zhLine: "「缓存命中率高到财务看了都想鼓掌。」",
    enLine: "Your cache hit rate is doing more budgeting than finance.",
  },
  {
    id: "vibe-native",
    zh: "Vibe Coding 原住民",
    en: "Vibe-Coding Native",
    zhLine: "「需求还没写完，你已经和 Agent 对上暗号了。」",
    enLine: "The spec is still a vibe. You and the agent already speak fluent shorthand.",
  },
  {
    id: "commander",
    zh: "多 Agent 指挥官",
    en: "Multi-Agent Commander",
    zhLine: "「一个不够，你同时开了好几路生产线。」",
    enLine: "One agent is a hobby. You run a small factory floor.",
  },
  {
    id: "model-wanderer",
    zh: "模型海王",
    en: "Model Hopper",
    zhLine: "「新模型一发布，你的默认选项就换人了。」",
    enLine: "A new model drops and your default quietly changes overnight.",
  },
  {
    id: "loyalist",
    zh: "原教旨主义者",
    en: "Ride-or-Die Loyalist",
    zhLine: "「工具可以换皮肤，主力 Agent 不换。」",
    enLine: "Themes change. Your main agent does not.",
  },
  {
    id: "bug-tamer",
    zh: "报错驯兽师",
    en: "Stack-Trace Tamer",
    zhLine: "「你不是在骂模型，你是在做结对验收。」",
    enLine: "That was not rage. That was a very thorough code review.",
  },
  {
    id: "marathon",
    zh: "马拉松结对选手",
    en: "Pairing Marathoner",
    zhLine: "「一开会话，键盘和 Agent 一起加班到天亮。」",
    enLine: "One session, two workers, and a sunrise nobody asked for.",
  },
  {
    id: "streak",
    zh: "全勤打卡选手",
    en: "Streak Keeper",
    zhLine: "「日历比 KPI 诚实：你几乎天天都在场。」",
    enLine: "The calendar is the honest KPI. You kept showing up.",
  },
];

export function pickLoyalty(report: Pick<WrappedReport, "agentShares" | "topModels">): LoyaltyBadge {
  const top = report.agentShares[0];
  const activeAgents = report.agentShares.filter((a) => a.share >= 0.08).length;
  if (top && top.share >= 0.8) {
    return { id: "loyalist", zh: "原教旨主义者", en: "Ride-or-Die Loyalist" };
  }
  if (activeAgents >= 3) {
    return { id: "commander", zh: "多 Agent 指挥官", en: "Multi-Agent Commander" };
  }
  if (report.topModels.length >= 4) {
    return { id: "wanderer", zh: "模型海王", en: "Model Hopper" };
  }
  return { id: "regular", zh: "稳定搭子", en: "Steady Pair" };
}

export function pickPersona(input: {
  tokens: number;
  cacheHitRate: number;
  lateNightShare: number;
  latestHour: number | null;
  agentCount: number;
  modelCount: number;
  topShare: number;
  polite: number;
  pushback: number;
  longestMinutes: number;
  streak: number;
  sessions: number;
}): Persona {
  if (!input.sessions) {
    return {
      id: "no-data",
      zh: "暂无会话记录",
      en: "No recorded sessions",
      zhLine: "用 --diagnose 核对本地日志和统计年份。",
      enLine: "Run --diagnose to check local logs and the selected year.",
    };
  }
  const scores: Record<string, number> = {
    "night-foreman":
      input.lateNightShare * 140 +
      (input.latestHour != null && input.latestHour <= 4 ? 40 : 0) +
      (input.latestHour != null && input.latestHour <= 4 && input.lateNightShare >= 0.3 ? 40 : 0),
    "token-creator": input.tokens >= 10_000_000 ? 55 + Math.min(20, input.tokens / 10_000_000) : 0,
    "cache-master": input.cacheHitRate >= 0.55 ? input.cacheHitRate * 100 : 0,
    "vibe-native": input.sessions >= 40 && input.polite >= input.pushback ? 55 : input.polite > 20 ? 35 : 0,
    commander: input.agentCount >= 3 ? 60 + input.agentCount * 4 : 0,
    "model-wanderer": input.modelCount >= 5 ? 58 : 0,
    loyalist: input.topShare >= 0.85 ? 62 : 0,
    "bug-tamer": input.pushback > input.polite && input.pushback >= 8 ? 57 : 0,
    marathon: input.longestMinutes >= 90 ? 50 + Math.min(20, input.longestMinutes / 30) : 0,
    streak: input.streak >= 10 ? 48 + input.streak : 0,
  };
  let best = PERSONAS[3];
  let bestScore = 0;
  for (const persona of PERSONAS) {
    const score = scores[persona.id] ?? 0;
    if (score > bestScore) {
      best = persona;
      bestScore = score;
    }
  }
  return best;
}
