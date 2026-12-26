import type { LoyaltyBadge, Persona, WrappedReport } from "./types.js";

type Receipt = Omit<WrappedReport, "loyalty" | "persona">;
type Dialogue = Pick<Receipt["totals"], "prompts" | "turns">;
const compact = new Intl.NumberFormat("zh-CN", { notation: "compact", maximumFractionDigits: 2 });

export function pickLoyalty(report: Pick<Receipt, "agentShares" | "topModels">): LoyaltyBadge {
  const top = report.agentShares[0];
  if (top && top.share >= 0.8) {
    return { id: "loyalist", zh: "一家到底", en: "House Favorite" };
  }
  if (report.agentShares.filter((a) => a.share >= 0.08).length >= 3) {
    return { id: "commander", zh: "货比三家", en: "Comparison Shopper" };
  }
  if (report.topModels.length >= 4) {
    return { id: "wanderer", zh: "模型自助餐", en: "Model Buffet" };
  }
  return { id: "regular", zh: "主副搭配", en: "Mix and Match" };
}

// Each qualifying trait can earn up to 30 more points as the signal gets stronger.
function score(value: number, threshold: number, ceiling: number, base: number): number {
  if (value < threshold) return 0;
  return base + 30 * Math.min(1, (value - threshold) / (ceiling - threshold));
}

function everydayPersona(report: Receipt): Persona {
  const { sessions, tokens } = report.totals;
  const tally = `记到 ${sessions} 场会话` + (tokens ? `、${compact.format(tokens)} Token` : "");
  if (!sessions) {
    return {
      id: "no-data", zh: "空白小票", en: "Blank Receipt",
      zhLine: `${report.year} 年还没对上账。命令后加 --diagnose，看看哪路日志没读到。`,
      enLine: `No sessions found for ${report.year}. Run --diagnose to check your logs.`,
    };
  }
  if (sessions <= 3) {
    return {
      id: "trial", zh: "新店试营业", en: "Soft Opening",
      zhLine: tally + (sessions === 1 ? "。主打一个精准出手。" : "。账本刚开张，明年接着记。"),
      enLine: `${sessions} recorded ${sessions === 1 ? "session" : "sessions"}. The ink is still fresh.`,
    };
  }
  if (sessions < 30) {
    return {
      id: "occasional", zh: "点到为止", en: "À La Carte",
      zhLine: tally + "。按需点单，不办年卡。",
      enLine: `${sessions} sessions on the receipt. Just the right amount of help.`,
    };
  }
  return {
    id: "steady", zh: "稳定输出", en: "Steady Regular",
    zhLine: tally + "。一笔一笔，也攒了这么长一张。",
    enLine: `${sessions} sessions. One line at a time, that receipt got long.`,
  };
}

export function pickPersona(report: Receipt, paired: Dialogue = report.totals): Persona {
  const { tokens, cacheHitRate, cacheRead, sessions, booksSanti } = report.totals;
  if (sessions <= 3) return everydayPersona(report);

  const matches: { score: number; persona: Persona }[] = [];
  function add(points: number, persona: Persona) {
    if (points > 0) matches.push({ score: points, persona });
  }

  const night = report.latestNight;
  const nightCount = report.hourly.reduce((n, count, hour) => hour >= 22 || hour < 6 ? n + count : n, 0);
  const nightShare = nightCount / Math.max(1, report.hourly.reduce((n, count) => n + count, 0));
  if (nightCount >= 20 && nightShare >= 0.25 && night.at) {
    const bonus = night.hour != null && night.hour >= 1 && night.hour <= 5 ? 10 : 0;
    const nightPct = Math.round(nightShare * 100);
    const latest = `${night.dateLabel} ${night.timeLabel}`;
    const aside = night.hour === 23 ? `差 ${60 - Number(night.timeLabel.slice(-2))} 分钟就跨日。` : "小票先困了。";
    add(score(nightShare, 0.25, 0.6, 70) + bonus, {
      id: "night-foreman", zh: "深夜营业中", en: "Open Late",
      zhLine: `夜间记录占 ${nightPct}%，最晚一笔 ${latest}。${aside}`,
      enLine: `${nightPct}% of activity after hours. Latest entry at ${latest}. Even the receipt got sleepy.`,
    });
  }

  if (tokens > 0 && !report.tokenDataPartial) {
    add(score(Math.log10(tokens / 50_000_000), 0, 1, 58), {
      id: "token-creator", zh: "词元大户", en: "Token Tycoon",
      zhLine: `全年 ${compact.format(tokens)} Token，约等于把《三体》过了 ${booksSanti} 遍。`,
      enLine: `${tokens.toLocaleString("en-US")} tokens. Roughly ${booksSanti} novel-length reads.`,
    });
    if (tokens >= 5_000_000) {
      const hit = Math.round(cacheHitRate * 100);
      add(score(cacheHitRate, 0.85, 0.97, 50), {
        id: "cache-master", zh: "缓存回头客", en: "Cache Regular",
        zhLine: `缓存命中率 ${hit}%，${compact.format(cacheRead)} Token 是老上下文回头光顾。`,
        enLine: `A ${hit}% cache hit rate. The context window knows your usual.`,
      });
    }
  }

  if (paired.prompts >= 100) {
    const ratio = paired.turns / paired.prompts;
    add(score(ratio, 3, 8, 66), {
      id: "vibe-native", zh: "君子动口派", en: "Prompt Conductor",
      zhLine: `你发 ${paired.prompts} 条，Agent 跑了 ${paired.turns} 轮。君子动口，它动手。`,
      enLine: `${paired.prompts} prompts, ${paired.turns} agent turns. That's ${ratio.toFixed(1)} turns per prompt.`,
    });
  }

  const top = report.favoriteAgent;
  if (top) {
    const share = Math.round(top.share * 100);
    const active = report.agentShares.filter((a) => a.share >= 0.08).length;
    add(score(active, 3, 5, 62), {
      id: "commander", zh: "Agent 全家桶", en: "Agent Sampler",
      zhLine: `${report.agentShares.length} 家 Agent 都上过账，主力 ${top.name} 占 ${share}% 的${tokens ? "用量" : "会话"}。替补席坐满了。`,
      enLine: `${report.agentShares.length} agents on the receipt. ${top.name} leads with ${share}%.`,
    });
    if (sessions >= 20) {
      const single = report.agentShares.length === 1;
      const rotation = report.topModels.length >= 3 ? "铁打的搭子，流水的模型。" : "";
      add(score(top.share, 0.85, 1, 55), {
        id: "loyalist", zh: "铁打的搭子", en: "The Usual",
        zhLine: single
          ? `只记到 ${top.name} 一家，${sessions} 场都归它。` + rotation
          : `${sessions} 场里有 ${top.sessions} 场找了 ${top.name}。` + (tokens ? `它占了 ${share}% 的用量。` : "") + rotation,
        enLine: `${top.name} was there for ${top.sessions} of ${sessions} sessions.`,
      });
    }
  }

  const model = report.topModels[0];
  const known = tokens - report.unattributedTokens;
  if (model && known > 0 && model.tokens <= known / 2) {
    const share = Math.round(model.tokens / known * 100);
    add(score(report.topModels.length, 4, 8, 62), {
      id: "model-wanderer", zh: "模型雨露均沾", en: "Model Sampler",
      zhLine: `记到 ${report.topModels.length} 个模型，榜首占已知用量的 ${share}%。谁都别想独宠。`,
      enLine: `${report.topModels.length} models. Even the front-runner took only ${share}% of attributed tokens.`,
    });
  }

  const { politeCount, pushbackCount, longestSession, longestStreakDays } = report;
  if (pushbackCount >= 15) {
    add(score(pushbackCount / Math.max(1, politeCount), 1.2, 3, 68), {
      id: "bug-tamer", zh: "终于当上甲方", en: "Final Approver",
      zhLine: `较真词 ${pushbackCount} 次，客气词 ${politeCount} 次。今年终于轮到你当甲方。`,
      enLine: `${pushbackCount} fix and error phrases, ${politeCount} polite ones. You get the final say.`,
    });
  }
  if (longestSession && longestSession.turns >= 30) {
    const { minutes, turns } = longestSession;
    const duration = `${Math.floor(minutes / 60)} 小时` + (minutes % 60 ? ` ${minutes % 60} 分` : "");
    add(score(minutes, 120, 360, 64), {
      id: "marathon", zh: "会话续航王", en: "Long Haul",
      zhLine: `最长一场 ${turns} 轮，首尾跨了 ${duration}。电影都散场了。`,
      enLine: `${turns} turns spanning ${minutes} minutes from first entry to last. Roll credits.`,
    });
  }
  add(score(longestStreakDays, 14, 60, 64), {
    id: "streak", zh: "连更选手", en: "Streak Keeper",
    zhLine: `最长连更 ${longestStreakDays} 天，比大多数 flag 活得久。`,
    enLine: `${longestStreakDays} days in a row. That's quite a run of receipts.`,
  });

  if (!matches.length) return everydayPersona(report);
  matches.sort((a, b) => b.score - a.score);
  const also = matches.slice(1, 3).map(({ persona: { id, zh, en } }) => ({ id, zh, en }));
  return { ...matches[0].persona, also };
}

export function finishReport(report: Receipt, paired?: Dialogue): WrappedReport {
  return { ...report, loyalty: pickLoyalty(report), persona: pickPersona(report, paired) };
}
