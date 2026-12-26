import type { WrappedReport } from "./types.js";

type Lang = "zh" | "en";
const copy = (lang: Lang) => (zh: string, en: string) => lang === "zh" ? zh : en;
const pct = (n: number) => n > 0 && n < 0.005 ? "<1%" : Math.round(n * 100) + "%";
const numbers = {
  zh: new Intl.NumberFormat("zh-CN", { notation: "compact", maximumFractionDigits: 2 }),
  en: new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 2 }),
};
const compact = (n: number, lang: Lang) => numbers[lang].format(n).replace(/([万亿])$/, " $1");

export function spanAside(minutes: number, lang: Lang) {
  const t = copy(lang);
  if (minutes < 60) return t("短跑一场，收工。", "A short run, then done.");
  if (minutes < 120) return t("一集长节目刚好结束。", "About one long episode.");
  if (minutes < 180) return t("电影散场，彩蛋也放完了。", "Long enough for the post-credits scene.");
  if (minutes === 180) return t("刚好一部《奥本海默》。", "One screening of Oppenheimer.");
  if (minutes < 270) return t(`《奥本海默》放完，还多 ${minutes - 180} 分钟。`, `Oppenheimer plus ${minutes - 180} minutes.`);
  if (minutes < 360) return t("够坐一趟京沪高铁了。", "About a Beijing–Shanghai bullet train ride.");
  return t("两部《奥本海默》连放都够了。", "Enough time for Oppenheimer twice.");
}

export function streakAside(days: number, lang: Lang) {
  const t = copy(lang);
  if (days < 7) return t("还没凑满一周。", "A short run.");
  if (days < 14) return t("完整的一周，先记上。", "A full week on record.");
  if (days < 21) return t("比新年 Flag 活得久。", "It outlasted the New Year’s resolution.");
  if (days < 30) return t("21 天习惯理论，日志先做到了。", "The log reached three weeks first.");
  if (days < 60) return t("整整一个月没有断档。", "A full month without a gap.");
  return t("连续性已经有自己的引力。", "The streak has its own gravity.");
}

function volume(r: WrappedReport, lang: Lang) {
  const t = copy(lang);
  const { tokens, booksSanti } = r.totals;
  if (!tokens) return { tier: "", quip: t("日志没记用量，只记到会话。", "Sessions were recorded, token usage was not."), books: "" };
  if (r.tokenDataPartial) return { tier: "", quip: t("部分账目缺失，只按已读到的用量展示。", "Partial records. Only reported usage is shown."), books: "" };
  const tiers: [string, string][] = [
    [t("试水", "Warm-up"), t("先试试水温。", "A first look at the water.")],
    [t("日常", "Daily"), t("已经是顺手工具。", "Already part of the routine.")],
    [t("重度", "Heavy"), t("这不是偶尔打开。", "This is more than occasional.")],
    [t("资深", "Seasoned"), t("上下文已经有历史。", "The context has a history now.")],
    [t("重仓", "Committed"), t("这是一笔长期协作。", "A long-term collaboration.")],
    [t("算力黑洞", "Compute Black Hole"), t("附近的 Token 都有去无回。", "Tokens nearby do not come back.")],
  ];
  const index = [1e6, 1e7, 5e7, 1e8, 5e8].filter((limit) => tokens >= limit).length;
  const [tier, quip] = tiers[index];
  const books = booksSanti < 1 ? t("还没凑够一遍《三体》，刚到红岸基地。", "Not one full read of The Three-Body Problem yet.")
    : booksSanti < 10 ? t(`《三体》过了 ${booksSanti} 遍，书架那本可以拆塑封了。`, `${booksSanti} reads of The Three-Body Problem.`)
    : booksSanti < 100 ? t(`《三体》${booksSanti} 遍，面壁计划都能背了。`, `${booksSanti} reads. Ready for the Wallfacer Project.`)
    : booksSanti >= 1000 ? t("智子锁住了基础物理，没锁住你的 Token。", "Even a sophon could not stop these tokens.")
    : t("这一年的上下文，已经够写一部设定集。", "Enough context for a whole setting bible.");
  return { tier, quip, books };
}

function preferences(r: WrappedReport, lang: Lang) {
  const t = copy(lang);
  const { topModels: models, agentShares: agents, totals, unattributedTokens: missing } = r;
  const known = Math.max(0, totals.tokens - missing);
  const [first, second] = models;
  const firstKnownShare = known && first ? first.tokens / known : 0;
  const secondKnownShare = known && second ? second.tokens / known : 0;
  const incomplete = r.tokenDataPartial || missing >= totals.tokens * 0.3;
  const shared = models.find((model) => model.agents.length >= 2);
  const seats = agents.length;
  const seating = seats === 1 ? t("单工具", "Single tool")
    : seats === 2 ? t("固定双排", "Fixed duo")
      : seats === 3 ? t("三路并行", "Three-way")
        : seats === 4 ? t("四路齐开", "Four-way")
          : t(`${seats} 路并行`, `${seats}-way parallel`);
  const headline = seats === 1 ? t("单工具单年", "One tool all year")
    : seats >= 4 ? t(`${seats} 路协作`, `${seats} tools in rotation`) : seating;
  const top = agents[0];
  const lead = top ? `${top.name} ${pct(top.share)}` : "";
  const table = !top ? "" : seats === 1
    ? t(`只记录到 ${top.name}，${top.sessions} 场会话都来自这里。`, `All ${top.sessions} sessions came from ${top.name}.`)
    : seats === 2
      ? t(`主力 ${lead}，另一端 ${agents[1].name} ${pct(agents[1].share)}。`, `Lead ${lead}. The other side is ${agents[1].name} at ${pct(agents[1].share)}.`)
      : t(`${top.name} 领跑，${totals.tokens ? "用量" : "会话"}占 ${pct(top.share)}。`, `${top.name} leads with ${pct(top.share)} of ${totals.tokens ? "tokens" : "sessions"}.`);
  let badge = "", line = "", link = "";
  const amount = (n: number) => compact(n, lang);
  if (first && !incomplete) {
    if (firstKnownShare >= 0.8) {
      badge = t("一模到底", "One brain all year");
      line = models.length === 1 && !missing
        ? totals.cacheRead > totals.input + totals.output
          ? t(`${first.name} 一颗脑，旧上下文越聊越厚。`, `One ${first.name} brain, with a deepening context.`)
          : t(`${first.name} 贡献了 ${amount(first.tokens)} Token，全年没有换芯。`, `${first.name} contributed ${amount(first.tokens)} tokens. No chip swap.`)
        : t(`${first.name} 占已署名用量的 ${pct(firstKnownShare)}，主脑位置很稳。`, `${first.name} takes ${pct(firstKnownShare)} of attributed usage. A stable primary brain.`);
    } else if (firstKnownShare >= 0.5 && secondKnownShare >= 0.15) {
      badge = t("双核并行", "Dual core");
      line = t(`${first.name} ${amount(first.tokens)}，${second.name} ${amount(second.tokens)}。左右脑各有分工。`, `${first.name} ${amount(first.tokens)} and ${second.name} ${amount(second.tokens)}. Two cores, distinct jobs.`);
    } else if (firstKnownShare <= 0.52 && secondKnownShare >= 0.35) {
      badge = t("左右脑互搏", "Two-way split");
      line = t(`${first.name} ${amount(first.tokens)}，${second.name} ${amount(second.tokens)}。今年没有唯一答案。`, `${first.name} ${amount(first.tokens)} versus ${second.name} ${amount(second.tokens)}. No single answer this year.`);
    } else if (firstKnownShare < 0.35 && models.filter((model) => model.tokens >= known * 0.15).length >= 3) {
      badge = t("模型端水官", "Model Balancer");
      line = t(`${amount(known)} Token 分给 ${models.length} 款模型，第一名也只占 ${pct(firstKnownShare)}。分配相当民主。`, `${amount(known)} tokens across ${models.length} models. The leader has only ${pct(firstKnownShare)}. Very democratic.`);
    } else if (models.length >= 5) {
      badge = t("模型集邮", "Model Collector");
      line = t(`全年调用 ${models.length} 款模型，像在收集不同的解法。`, `${models.length} models in rotation, collecting different ways to solve things.`);
    } else {
      line = t(`${first.name} 贡献了 ${amount(first.tokens)} Token。`, `${first.name} contributed ${amount(first.tokens)} tokens.`);
    }
    if (models.length === 1 && first.agents.length >= 2) link = t("同芯跨壳", "Same brain, many shells");
    else if (models.some((model) => model.agents.length >= 3)) link = t("跨工具复用", "Shared across tools");
    else if (seats === 1 && models.length >= 3) link = t("一端多脑", "One tool, many brains");
    else if (!shared && seats >= 2 && models.length > 1) link = t("各有专长", "Separate specialties");
  } else if (first) {
    line = r.tokenDataPartial
      ? t(`账目不全，已记到 ${models.length} 款模型，暂不判断偏好。`, `Partial records. ${models.length} named models, no preference verdict.`)
      : t(`${pct(missing / Math.max(1, totals.tokens))} 用量没有模型名，先保留事实。`, `${pct(missing / Math.max(1, totals.tokens))} has no model name. Facts stay separate.`);
  }
  const reuse = shared ? t(`${shared.name} 出现在 ${shared.agents.join("、")} 的记录里。同一颗脑，换了几层壳。`,
    `${shared.name} appears under ${shared.agents.join(", ")}. Same brain, more than one shell.`) : "";
  const split = !first ? "" : missing
    ? `${pct(first.share)} ${t("占总量", "total")} · ${pct(firstKnownShare)} ${t("占已署名", "attributed")}`
    : pct(first.share);
  return { seating, headline, table, badge, line, link, reuse, split };
}

function rhythm(r: WrappedReport, lang: Lang) {
  const t = copy(lang);
  const max = Math.max(...r.hourly);
  const h = r.hourly.indexOf(max);
  const ties = r.hourly.filter((value) => value === max).length;
  const peak = !max ? t("没有峰值", "No peak recorded") : ties > 1 ? t(`${ties} 个钟点并列最忙`, `${ties} hours tied for peak`)
    : h < 6 ? t(`全年最忙在凌晨 ${h} 点`, `Peak hour · ${h || 12} AM`)
      : h < 9 ? t(`早上 ${h} 点最忙`, `Peak hour · ${h} AM`)
        : h < 12 ? t(`上午 ${h} 点最忙`, `Peak hour · ${h} AM`)
          : h < 14 ? t("午间最忙", "Midday peak")
            : h < 18 ? t(`下午 ${h - 12} 点最忙`, `Peak hour · ${h - 12} PM`)
              : h < 22 ? t(`晚上 ${h - 12} 点最忙`, `Peak hour · ${h - 12} PM`)
                : t(`${h} 点最忙，夜间曲线抬头`, `Peak hour · ${h - 12} PM`);
  const pad = (value: number) => String(value).padStart(2, "0");
  const gaps = r.hourly.filter((value) => !value).length;
  let gap = gaps ? t(`${gaps} 个钟点没有记录。`, `${gaps} hours have no entries.`) : t("24 个钟点都被点亮过。", "All 24 hours have activity.");
  const start = r.hourly.findIndex((value, i, values) => !value && values[(i + 23) % 24]);
  if (start >= 0 && Array.from({ length: gaps }, (_, i) => r.hourly[(start + i) % 24]).every((value) => !value)) {
    gap = `${pad(start)}:00–${pad((start + gaps - 1) % 24)}:59 ` + t("没有记录，终端安静了一段。", "has no activity. The terminal went quiet.");
  }
  const nights = r.hourly.reduce((sum, value, hour) => sum + (hour < 6 || hour >= 22 ? value : 0), 0);
  const total = r.hourly.reduce((sum, value) => sum + value, 0);
  const share = total ? nights / total : 0;
  const nightLine = !nights ? t("夜间零记录，日志没有见过凌晨的你。", "No overnight activity was recorded.")
    : share < 0.1 ? t("夜里偶尔亮一次。", "Occasional late activity.")
      : share < 0.25 ? t("夜间偶尔成为主场。", "Night hours show up now and then.")
        : share < 0.5 ? t("夜间曲线相当活跃。", "A lively after-hours curve.") : t("这份档案主要在夜间生成。", "This dossier was mostly written at night.");
  const day = r.totals.tokens ? r.busiestDay : null;
  const date = day?.date.slice(5).replace("-", ".");
  const same = !!r.latestNight.at && r.totals.sessions > 3 && date === r.latestNight.dateLabel;
  const weekday = day ? new Date(day.date + "T12:00:00Z").getUTCDay() : -1;
  const special = same ? t("年度决战日", "Decisive day") : weekday === 4 ? t("周四高峰", "Thursday peak")
    : weekday === 0 || weekday === 6 ? t("周末亮灯", "Weekend lights") : "";
  return { h, peak, gap, ties, same, special, nightLine, share: pct(share), streak: streakAside(r.longestStreakDays, lang) };
}

function pairing(r: WrappedReport, lang: Lang) {
  const t = copy(lang);
  const { politeCount: polite, pushbackCount: fix } = r;
  const thin = polite + fix < 5;
  const courteous = !thin && polite >= fix * 1.2;
  const strict = !thin && fix >= polite * 1.2;
  const title = thin ? t("人狠话不多", "Few words, clear intent")
    : courteous ? t("碳基礼貌", "Cyber courtesy")
      : strict ? t("验收严格", "Strict acceptance") : t("恩威并施", "Kind and exacting");
  const verdict = thin ? t("样本太少，只记录事实，不替你定性。", "Small sample. Facts only, no personality verdict.")
    : courteous && fix && polite >= fix * 2 ? t(`客气是较真的 ${(polite / fix).toFixed(1)} 倍。边界清楚，语气也留余地。`, `Polite phrases outnumber fixes ${(polite / fix).toFixed(1)} to one.`)
      : courteous ? t(`命中 ${polite} 次客气词，碳基礼貌在线。`, `${polite} polite phrases. Carbon-based courtesy is online.`)
        : strict && fix >= polite * 2 ? t("验收这关守得很严，模糊答案没有通行证。", "Quality control was strict. Vague answers had no pass.")
          : strict ? t(`较真词多 ${fix - polite} 次，交付边界写得很清楚。`, `${fix - polite} more fix phrases. The acceptance bar was clear.`)
            : t("客气和较真接近五五开。", "Courtesy and corrections were close to even.");
  return { title, verdict };
}

/** Compose deterministic copy from a local report. Kept under the old export name for API compatibility. */
export function composeDossier(r: WrappedReport, lang: Lang) {
  const t = copy(lang);
  const { totals: x, politeCount: polite, pushbackCount: fix, latestNight: night, longestStreakDays: days, pairedDialogue: paired } = r;
  const vol = volume(r, lang);
  const model = preferences(r, lang);
  const time = rhythm(r, lang);
  const words = pairing(r, lang);
  const id = r.persona.id;
  const complete = x.tokens > 0 && !r.tokenDataPartial;
  const per = complete && x.sessions ? x.tokens / x.sessions : 0;
  const io = x.input + x.output;
  const long = r.longestSession;
  const ratio = paired && paired.prompts && paired.turns ? paired.turns / paired.prompts : 0;
  const ratioNote = ratio < 1.5 ? t("一问一答，节奏像即时聊天。", "A steady chat-like rhythm.")
    : ratio < 3 ? t("说一句，它多走两步。", "One prompt, a few extra steps.")
      : ratio < 6 ? t("你负责指挥，Agent 负责执行。", "You direct. The agent executes.")
        : t("你负责开口，剩下的交给执行链。", "You set the direction. The execution chain runs.");
  const avg = r.avgTurnsPerSession;
  const pace = avg < 5 ? t("快进快出。", "Fast in, fast out.") : avg < 15 ? t("一轮一轮推进。", "Steady iteration.")
    : avg < 40 ? t("坐下来把上下文聊完整。", "Enough turns to build context.") : t("一个问题，接着又开了很多分支。", "One problem, many branches.");
  const usage = !complete ? "" : x.cacheRead >= x.tokens / 2 ? t("上下文续航", "Context endurance")
    : x.cacheWrite >= x.tokens * 0.3 ? t("频繁预热", "Frequent warm-up")
      : io && x.output / io >= 0.25 ? t("输出驱动", "Output driven")
        : io && x.output / io <= 0.05 ? t("背景投喂", "Context heavy")
          : x.cacheHitRate >= 0.8 ? t("缓存复用", "Cache reuse") : "";
  const paceTag = per >= 500_000 ? t("重炮场次", "Heavy sessions") : per && per <= 50_000 ? t("快问快答", "Quick exchanges") : "";
  const voice = polite + fix < 5 ? "" : polite > fix * 1.3 ? t("赛博礼貌", "Cyber courtesy")
    : fix > polite * 1.3 ? t("甲方验收", "Final acceptance")
      : Math.min(polite, fix) >= 50 ? t("恩威并施", "Kind and exacting") : "";
  const count = r.topModels.length;
  const one = complete && count === 1 && !r.unattributedTokens;
  const known = complete && count > 0 && r.unattributedTokens < x.tokens * 0.3;
  const amount = (n: number) => compact(n, lang);
  const top = r.topModels[0]?.name || "";
  const quote = () => {
    if (!x.sessions) return "";
    if (x.sessions <= 3) return t("档案刚开始写，明年再看完整轨迹。", "The dossier has just begun.");
    if (time.same && !r.tokenDataPartial) return t(`${night.dateLabel}，全年最忙，也全年最晚。`, `${night.dateLabel}. Busiest day, latest night.`);
    if (complete && x.cacheRead > io && id !== "cache-architect") {
      const cached = amount(x.cacheRead);
      if (x.tokens >= 5e8) return t(`${cached} Token 来自缓存，旧上下文已经有包浆。`, `${cached} tokens came from cache. The context has patina.`);
      if (known && count >= 3) return t(`${cached} Token 被复用，底下有 ${count} 款模型接力。`, `${cached} tokens were reused across ${count} models.`);
      return t(`${cached} Token 来自缓存，这个项目已经聊熟了。`, `${cached} tokens came from cache. This project is familiar now.`);
    }
    if (complete && id !== "final-say" && fix >= 15 && fix >= polite * 1.2 && x.tokens >= fix) {
      const rate = new Intl.NumberFormat(lang === "zh" ? "zh-CN" : "en-US", { notation: "compact", maximumSignificantDigits: 3 }).format(x.tokens / fix);
      return t(`平均每 ${rate} Token 记一次较真。`, `One correction for every ${rate} tokens.`);
    }
    if (id !== "night-resident" && time.ties === 1 && time.h < 6) return time.peak + t("。", ".");
    if (id !== "vibe-native" && ratio >= 5) return t(`你说一句，它跑 ${ratio.toFixed(1)} 轮。`, `One prompt, ${ratio.toFixed(1)} turns.`);
    if (id !== "marathon" && long && long.minutes >= 180) return t("最长一场，《奥本海默》都放完了。", "The longest session outlasted Oppenheimer.");
    if (id !== "cache-architect" && complete && x.cacheRead > io) return t(`缓存读取 ${amount(x.cacheRead)}，比新鲜输入输出还多。`, `${amount(x.cacheRead)} cache-read tokens, more than fresh input and output.`);
    if (id !== "final-say" && fix >= 15 && fix >= polite * 1.2) return t(`较真词 ${fix} 次，验收边界写得很清楚。`, `${fix} fix phrases. The acceptance bar was clear.`);
    if (polite >= 20 && polite >= fix * 2) return t(`碳基对硅基的礼貌，命中 ${polite} 次。`, `${polite} courtesy phrases from carbon to silicon.`);
    if (id !== "streak" && days >= 21) return t(`连续 ${days} 天没有断档，比年初 Flag 活得久。`, `${days} days in a row, outlasting the resolution.`);
    if (id !== "multi-agent-operator" && r.agentShares.length >= 3) return t(`${model.headline}，${r.favoriteAgent?.name || "主力 Agent"} 领跑。`, `${model.headline}. ${r.favoriteAgent?.name || "The lead agent"} is ahead.`);
    if (complete && io && x.output / io >= 0.25) return t(`这一年净输出 ${amount(x.output)} Token。`, `${amount(x.output)} tokens were written this year.`);
    if (vol.tier && id !== "token-heavyweight") return t(`${vol.tier}，场均 ${amount(Math.round(per))} Token。`, `${vol.tier}, ${amount(Math.round(per))} tokens per session.`);
    if (x.tokens && !complete) return t(`账还没齐，已记下 ${amount(x.tokens)} Token。`, `Partial record. ${amount(x.tokens)} tokens are visible.`);
    return t(`记到 ${x.sessions} 场会话，轨迹一条条都在。`, `${x.sessions} sessions, line by line.`);
  };
  const manager = () => {
    if (x.sessions <= 3) return "";
    if (!known && count) return t(`仅 ${top} 有明确用量，已记到 ${amount(r.topModels[0].tokens)} Token。`, `${top} is the only model with a clear count: ${amount(r.topModels[0].tokens)} tokens.`);
    if (!known && r.favoriteAgent) return t(`模型名不全，${r.favoriteAgent.name} 仍留下 ${r.favoriteAgent.sessions} 场会话。`, `Model names are incomplete, but ${r.favoriteAgent.name} still left ${r.favoriteAgent.sessions} sessions.`);
    if (time.same && polite >= 10 && fix >= 10) return t(`客气词 ${polite} 次，较真词 ${fix} 次，语气和验收两边都在。`, `${polite} polite phrases and ${fix} fixes. Courtesy and acceptance both show up.`);
    if (known && days >= 14 && x.tokens >= 5e8 && count >= 3) return t(`连签 ${days} 天，${count} 款模型，${amount(x.tokens)} Token。年度档案信息量很足。`, `${days} days, ${count} models, ${amount(x.tokens)} tokens. A dense annual dossier.`);
    if (one && days >= 14) return t(`连签 ${days} 天，模型只认 ${top}。`, `${days} days in a row, with only ${top}.`);
    if (known && days >= 14 && count >= 3) return t(`连签 ${days} 天，${count} 款模型留下记录，${top} 领衔。`, `${days} days in a row, ${count} models, led by ${top}.`);
    if (one && x.tokens >= 1e8) return t(`${amount(x.tokens)} 全押 ${top}，这是高度集中的选择。`, `All ${amount(x.tokens)} went to ${top}. A concentrated choice.`);
    if (one && fix >= 15 && fix >= polite * 1.2) return t(`较真词 ${fix} 次，账上始终只有 ${top}。`, `${fix} fix phrases, with ${top} throughout.`);
    if (one && model.link) return t(`${r.topModels[0].agents.length} 款工具，底下是同一颗 ${top}。`, `${r.topModels[0].agents.length} tools, one ${top} brain underneath.`);
    if (known && polite > 0 && polite > fix * 1.3) return t(`${top} 是主力，另外还有 ${polite} 次客气词。`, `${top} leads, with ${polite} courtesy phrases on the side.`);
    if (complete && x.tokens >= 1e8 && x.sessions < 100) return t(`场次不多，场均信息量很大。`, `Few sessions, heavy sessions.`);
    if (complete && x.tokens < 5e7 && days >= 30) return t(`用量克制，但连续 ${days} 天不断档。`, `Modest usage, but ${days} days without a gap.`);
    if (long && long.turns >= 200 && fix > polite * 1.3) return t(`最长一场 ${long.turns} 轮，耐心和验收都在线。`, `${long.turns} turns. Patience and quality control both held.`);
    if (complete && x.cacheRead >= x.tokens * 0.5 && per >= 5e5) return t("高缓存、重场次，旧上下文承担了主力。", "High cache reuse and heavy sessions. Old context did the heavy lifting.");
    if (complete && io && x.output / io >= 0.25 && polite > fix * 1.3 && polite >= 5) return t("净输出很有分量，客气词也给足。", "Strong output, with plenty of courtesy.");
    if (known && count >= 2) return t(`${count} 款模型留下记录，${top} 贡献了 ${amount(r.topModels[0].tokens)} Token。`, `${count} models left records. ${top} contributed ${amount(r.topModels[0].tokens)} tokens.`);
    return one ? t(`这份档案从头到尾都由 ${top} 参与。`, `${top} appears throughout this dossier.`) : "";
  };
  const tags = [vol.tier, model.badge === r.persona[lang] ? model.link : model.badge || model.link, usage, paceTag, voice]
    .filter(Boolean).slice(0, 3);
  return {
    ...vol, model, time, words, ratio, ratioNote, pace, usage, paceTag, voice, per, tags,
    duration: long?.minutes ? spanAside(long.minutes, lang) : "", quote: quote(), manager: manager(),
  };
}

export const composeReceipt = composeDossier;
