import type { WrappedReport } from "./types.js";

type Lang = "zh" | "en";
const copy = (lang: Lang) => (zh: string, en: string) => lang === "zh" ? zh : en;
const pct = (n: number) => n > 0 && n < .005 ? "<1%" : Math.round(n * 100) + "%";
const numbers = {
  zh: new Intl.NumberFormat("zh-CN", { notation: "compact", maximumFractionDigits: 2 }),
  en: new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 2 }),
};
const compact = (n: number, lang: Lang) => numbers[lang].format(n).replace(/([万亿])$/, " $1");

export function spanAside(m: number, lang: Lang) {
  const t = copy(lang);
  if (m < 60) return t("短平快。", "In and out.");
  if (m < 120) return t("一集综艺的长度。", "About one long TV special.");
  if (m < 180) return t("电影散场，彩蛋都放完了。", "Long enough for the post-credits scene.");
  if (m === 180) return t("刚好一部《奥本海默》。", "One screening of Oppenheimer.");
  if (m < 270) return t(`《奥本海默》放完，还多 ${m - 180} 分钟。`, `Oppenheimer plus ${m - 180} minutes.`);
  if (m < 360) return t("够坐一趟京沪高铁了。", "About a Beijing–Shanghai bullet train ride.");
  return t("两部《奥本海默》连放都够了。", "Enough time for Oppenheimer twice.");
}

export function streakAside(n: number, lang: Lang) {
  const t = copy(lang);
  if (n < 7) return t("一周没凑满。", "A short run.");
  if (n < 14) return t("一周起步。", "A full week on the books.");
  if (n < 21) return t("比新年 flag 活得久。", "Outlasted a New Year’s resolution.");
  if (n < 30) return t("都说 21 天养成习惯，你的记录先到了。", "A three-week habit, on paper.");
  if (n < 60) return t("整整 30 天没断签。", "A full 30 days without a break.");
  return t("多邻国的猫头鹰都不用催。", "The language owl can take a day off.");
}

function volume(r: WrappedReport, lang: Lang) {
  const t = copy(lang);
  const { tokens, booksSanti: n } = r.totals;
  if (!tokens) return { tier: "", quip: t("日志没记斤两，只记次数。", "Orders counted, portions unknown."), books: "" };
  if (r.tokenDataPartial) return { tier: "", quip: t("部分账目缺失，按已知结算。", "Partial records. Only reported usage counts."), books: "" };
  const tiers = [
    [t("试吃装", "Taster"), t("小份尝鲜。", "Just a taste.")],
    [t("小炒", "Small plate"), t("点菜克制，主打一个能跑就行。", "Just enough to make it run.")],
    [t("熟客", "Regular"), t("不用看菜单，老位置。", "No menu needed. The usual seat.")],
    ["VIP", t("老板大气，后厨记住你了。", "The kitchen knows your name.")],
    [t("大股东", "Shareholder"), t("这哪是点菜，这是入股。", "That order came with voting rights.")],
    [t("董事会", "Board member"), t("建议直接进董事会。", "Your place at the table is on the board.")],
  ];
  const [tier, quip] = tiers[[1e6, 1e7, 5e7, 1e8, 5e8].filter(limit => tokens >= limit).length];
  const books = n < 1 ? t("还没读完一本《三体》，刚到红岸基地。", "Still at Red Coast Base.")
    : n < 10 ? t(`《三体》过了 ${n} 遍，比书架上那本没拆塑封的强。`, `About ${n} reads of The Three-Body Problem.`)
    : n < 100 ? t(`《三体》${n} 遍，面壁计划都能背了。`, `${n} reads. Ready for the Wallfacer Project.`)
    : n >= 1000 ? t("智子锁住了物理学，没锁住你的 Token。", "Even a sophon couldn’t stop these tokens.")
    : r.politeCount && r.pushbackCount ? t("礼数和验收，两手都硬。", "Manners and quality control, both on the house.")
    : t("面壁计划都能背了。", "Enough to memorize the Wallfacer Project.");
  return { tier, quip, books };
}

function preferences(r: WrappedReport, lang: Lang) {
  const t = copy(lang);
  const { topModels: models, agentShares: agents, totals, unattributedTokens: missing } = r;
  const known = totals.tokens - missing;
  const [first, second] = models;
  const a = known && first ? first.tokens / known : 0;
  const b = known && second ? second.tokens / known : 0;
  const incomplete = r.tokenDataPartial || missing >= totals.tokens * .3;
  const shared = models.find(m => m.agents.length >= 2);
  const seats = agents.length;
  const seating = seats === 1 ? t("单排", "Solo queue") : seats === 2 ? t("固定双排", "Duo queue")
    : seats === 3 ? t("三缺一", "One short of a table") : seats === 4 ? t("凑齐一桌", "Full table") : t("得加凳子", "Pull up a chair");
  const headline = seats === 1 ? t("单排一整年", "Solo queue") : seats === 4 ? t("四家都吃过，谁坐庄？", "Four kitchens. Who deals?")
    : seats > 4 ? t(`${seats} 家，得加凳子`, `${seats} agents. Pull up a chair`) : seating;
  const top = agents[0];
  const lead = top ? top.name + " " + pct(top.share) : "";
  const table = !top ? "" : seats === 1 ? t(`只记到 ${top.name} 一家，${top.sessions} 场都归它。`, `All ${top.sessions} sessions at ${top.name}.`)
    : seats === 2 ? t(`主 C ${lead}，辅助 ${agents[1].name} ${pct(agents[1].share)}。`, `Lead: ${lead}. Support: ${agents[1].name} ${pct(agents[1].share)}.`)
    : t(`${top.name} 坐庄，${totals.tokens ? "用量" : "场次"}占 ${pct(top.share)}。` + (seats === 3 ? "还差一家开局。" : seats > 4 ? "一桌坐不下了。" : ""),
        `${top.name} deals, with ${pct(top.share)} of ${totals.tokens ? "tokens" : "sessions"}.`);
  let badge = "", line = "", link = "";
  const amount = (n: number) => compact(n,lang);
  if (first && !incomplete) {
    if (a >= .8) {
      badge = t("一模到底", "One favorite");
      line = models.length === 1 && !missing
        ? totals.cacheRead > totals.input + totals.output
          ? t(`${first.name} 一口锅，汤越熬越浓。`, `One pot of ${first.name}. A long, slow simmer.`)
          : t(`${first.name} 一道吃到底，${amount(first.tokens)} Token 没换菜。`, `${amount(first.tokens)} tokens of ${first.name}. No substitutions.`)
        : t(`${first.name} 占已署名用量的 ${pct(a)}，菜单都翻出折痕了。`, `${first.name} takes ${pct(a)} of labeled tokens. A firm favorite.`);
    } else if (a >= .5 && b >= .15) {
      badge = t("主副驾", "Co-pilots");
      line = t(`${first.name} 掌勺 ${amount(first.tokens)}，${second.name} 帮厨 ${amount(second.tokens)}。`,
        `${first.name} is head chef (${amount(first.tokens)}). ${second.name} is sous-chef (${amount(second.tokens)}).`);
    } else if (a <= .5 && b >= .35) {
      badge = t("双开", "Double act");
      line = t(`${first.name} ${amount(first.tokens)}，${second.name} ${amount(second.tokens)}。左右脑互搏。`, `${first.name} (${amount(first.tokens)}) vs. ${second.name} (${amount(second.tokens)}). A close finish.`);
    } else if (a < .35 && models.filter(m => m.tokens >= known * .15).length >= 3) {
      badge = t("端水大师", "Balanced plate");
      line = totals.tokens >= 5e8
        ? t(`${amount(known)}分给 ${models.length} 款，${first.name} 也只拿 ${pct(a)}。董事会里没有一言堂。`, `${amount(known)} labeled tokens. Even ${first.name} has only ${pct(a)} of the vote.`)
        : t(`${first.name} 才占已署名用量的 ${pct(a)}，这碗水端得比产品经理还平。`, `Even ${first.name} takes just ${pct(a)} of labeled tokens. An impressively even pour.`);
    } else if (models.length >= 5) {
      badge = t("模型集邮", "Model collector");
      line = t(`集齐 ${models.length} 款，菜单都要翻页了。`, `${models.length} models. We need a bigger menu.`);
    } else {
      line = t(`${first.name} 这道招牌菜，点了 ${amount(first.tokens)} Token。`, `House special: ${amount(first.tokens)} tokens of ${first.name}.`);
    }
    if (models.length === 1 && first.agents.length >= 2) link = t("换壳不换芯", "One brain, many tools");
    else if (models.some(m => m.agents.length >= 3)) link = t("跨店上岗", "Across counters");
    else if (seats === 1 && models.length >= 3) link = t("一个工位三班倒", "One seat, three shifts");
    else if (!shared && seats >= 2 && models.length > 1) link = t("各司其职", "Separate stations");
  } else if (first) {
    line = r.tokenDataPartial ? t(`账目不全。已记到 ${models.length} 道菜，偏好先不盖章。`, `Partial records. ${models.length} named models, no preference stamp.`)
      : t(`${pct(missing / totals.tokens)} 没写菜名，偏好不下结论。`, `${pct(missing / totals.tokens)} unlabeled. Too early to call a favorite.`);
  }
  const reuse = shared ? t(`${shared.name} 在 ${shared.agents.join("、")} 都点过。同一道菜，换家店吃。`,
    `${shared.name} appears at ${shared.agents.join(", ")}. Same dish, different kitchens.`) : "";
  const split = !first ? "" : missing ? t(`占全部 ${pct(first.share)} · 不计未标明 ${pct(a)}`, `${pct(first.share)} total · ${pct(a)} labeled`) : pct(a);
  return { seating, headline, table, badge, line, link, reuse, split };
}

function rhythm(r: WrappedReport, lang: Lang) {
  const t = copy(lang);
  const max = Math.max(...r.hourly);
  const h = r.hourly.indexOf(max);
  const ties = r.hourly.filter(x => x === max).length;
  const peak = !max ? "" : ties > 1 ? t(`${ties} 个钟点并列最旺`, `${ties} hours tied for peak`)
    : h < 6 ? t(`全年最旺，凌晨 ${h} 点`, `Peak hour · ${h || 12} AM`)
    : h < 9 ? t(`早上 ${h} 点最旺`, `Breakfast rush · ${h} AM`)
    : h < 12 ? t(`上午 ${h} 点，开门红`, `Morning rush · ${h} AM`)
    : h < 14 ? t("午饭点最旺", "Lunch rush")
    : h < 18 ? t(`下午 ${h - 12} 点最旺`, `Tea time · ${h - 12} PM`)
    : h < 22 ? t(`晚上 ${h - 12} 点，黄金档`, `Prime time · ${h - 12} PM`)
    : t(`${h} 点最旺，夜宵档开张`, `Late bites · ${h - 12} PM`);
  const pad = (x: number) => String(x).padStart(2, "0");
  const gaps = r.hourly.filter(n => !n).length;
  let gap = gaps ? t(`${gaps} 个钟点没记到单。`, `${gaps} hours with no entries.`) : t("24 个钟点，都亮过灯。", "Lights on at every hour.");
  const start = r.hourly.findIndex((n, i, a) => !n && a[(i + 23) % 24]);
  if (start >= 0 && Array.from({ length: gaps }, (_, i) => r.hourly[(start + i) % 24]).every(n => !n)) {
    gap = pad(start) + ":00–" + pad((start + gaps - 1) % 24) + t(":59 没有记录，打烊。", ":59 · Closed on the books.");
  }
  const nights = r.hourly.reduce((acc, n, i) => i < 6 || i >= 22 ? acc + n : acc, 0);
  const share = nights / Math.max(1, r.hourly.reduce((s, n) => s + n, 0));
  const nightLine = !nights ? t("夜间零记录，小票没见过你凌晨的样子。", "No overnight entries.")
    : share < .1 ? t("夜里偶尔来一单。", "Occasional late bites.")
    : share < .25 ? t("夜宵是常点的。", "A regular late bite.")
    : share < .5 ? t("夜宵档也挺热闹。", "A lively late shift.") : t("这张小票主营夜宵。", "Late bites are the main course.");
  const day = r.totals.tokens ? r.busiestDay : null;
  const date = day?.date.slice(5).replace("-", ".");
  const same = !!r.latestNight.at && r.totals.sessions > 3 && date === r.latestNight.dateLabel;
  const weekday = day ? new Date(day.date + "T12:00:00Z").getUTCDay() : -1;
  const special = same ? t("同一天", "Same day") : weekday === 4 ? t("疯狂星期四", "Thursday special")
    : weekday === 0 || weekday === 6 ? t("周末不打烊", "Weekend special") : "";
  return { h, peak, gap, ties, same, special, nightLine, share: pct(share), streak: streakAside(r.longestStreakDays, lang) };
}

function pairing(r: WrappedReport, lang: Lang) {
  const t = copy(lang);
  const { politeCount: p, pushbackCount: f } = r;
  const thin = p + f < 5;
  const polite = !thin && p >= f * 1.2;
  const picky = !thin && f >= p * 1.2;
  const title = thin ? t("嘴上很省", "A light order") : polite ? t("对 AI 也客客气气", "Manners on the menu")
    : picky ? t("不好吃就说", "Send it back") : t("该夸夸，该改改", "Compliments and fixes");
  const verdict = thin ? t("样本太少，先不分派。", "Too few phrases to call it.")
    : polite && f && p >= f * 2 ? t(`客气是较真的 ${+(p / f).toFixed(1)} 倍。模型不一定懂，小票记住了。`, `Polite phrases outnumber fixes ${+(p/f).toFixed(1)} to one.`)
    : polite ? t(`碳基对硅基的礼貌，${p} 次。`, `${p} polite phrases. Carbon being kind to silicon.`)
    : picky && f >= p * 2 ? t("验收这关，你守得很严。", "Nothing gets past the taste test.")
    : picky ? t(`较真词多 ${f - p} 次，这才是熟客。`, `${f-p} more fixes. A discerning regular.`)
    : t("客气和较真，差不多五五开。", "Nearly even. Compliments with a side of fixes.");
  return { title, verdict };
}

/** Derive the printed copy only from this receipt. Never sample a random punchline. */
export function composeReceipt(r: WrappedReport, lang: Lang) {
  const t = copy(lang);
  const { totals: x, politeCount: p, pushbackCount: f, latestNight: night, longestStreakDays: days, pairedDialogue: paired } = r;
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
  const ratioNote = ratio < 1.5 ? t("一问一答，节奏像在微信聊天。", "A chat over the counter.")
    : ratio < 3 ? t("说一句，它多走两步。", "One order, a few extra steps.")
    : ratio < 6 ? t("君子动口，Agent 动手。", "You talk. The agent cooks.")
    : t("你负责开口，剩下的，包的。", "Just say the word. The kitchen has it covered.");
  const avg = r.avgTurnsPerSession;
  const pace = avg < 5 ? t("点完就走。", "Grab and go.") : avg < 15 ? t("一顿简餐的节奏。", "A quick lunch.")
    : avg < 40 ? t("坐下来慢慢吃。", "Take a seat and settle in.") : t("点完菜，又加了好几次单。", "Another round, and another.");
  const usage = !complete ? "" : x.cacheRead >= x.tokens / 2 ? t("回锅上下文", "Reheated context")
    : x.cacheWrite >= x.tokens * .3 ? t("预制菜", "Meal prep")
    : io && x.output / io >= .25 ? t("让它写", "More writing")
    : io && x.output / io <= .05 ? t("让它读", "More reading")
    : x.cacheHitRate >= .8 ? t("老菜熟客", "Cache regular") : "";
  const paceTag = per >= 500000 ? t("连续剧", "Box set") : per && per <= 50000 ? t("快问快答", "Quick bites") : "";
  const voice = p + f < 5 ? "" : p > f * 1.3 ? t("赛博礼貌", "Cyber courtesy") : f > p * 1.3 ? t("甲方本方", "Final say")
    : Math.min(p, f) >= 50 ? t("又客气又较真", "Kind but picky") : "";
  const count = r.topModels.length;
  const one = complete && count === 1 && !r.unattributedTokens;
  const known = complete && count > 0 && r.unattributedTokens < x.tokens * .3;
  const pot = complete && x.cacheRead > io && x.cacheRead >= x.tokens * .5;
  const amount = (n: number) => compact(n,lang);
  const top = r.topModels[0]?.name || "";
  const board = x.tokens >= 5e8;
  const quote = () => {
    if (!x.sessions) return "";
    if (x.sessions <= 3) return t("账本刚开张，先上一道招牌。", "Fresh ink. First dish on the house.");
    if (time.same && !r.tokenDataPartial) return t(`${night.dateLabel}，全年最忙，也全年最晚。`, `${night.dateLabel}. Busiest day, latest night.`);
    if (pot && id !== "cache-master") {
      const cached = amount(x.cacheRead);
      if (board) return t(`${cached}是回锅，汤底都熬成祖传的了。`, `${cached} reheated. That’s a family recipe.`);
      if (known && count >= 3) return t(`${cached}回锅，菜单上摆着 ${count} 口锅。`, `${cached} reheated, ${count} pots on the menu.`);
      return t(`${cached}是回锅，这锅汤底续上了。`, `${cached} reheated. A bottomless pot of broth.`);
    }
    if (complete && id !== "bug-tamer" && f >= 15 && f >= p * 1.2 && x.tokens >= f) {
      const rate = new Intl.NumberFormat(lang === "zh" ? "zh-CN" : "en-US", { notation: "compact", maximumSignificantDigits: 3 }).format(x.tokens / f);
      return t(`${vol.tier}也较真，平均每 ${rate} Token 记一回。`, `${vol.tier}. One fix phrase per ${rate} tokens.`);
    }
    if (id !== "night-foreman" && time.ties === 1 && time.h < 6) return time.peak + t("。", ".");
    if (id !== "vibe-native" && ratio >= 5) return t(`你说一句，它跑 ${+ratio.toFixed(1)} 轮。`, `One order, ${+ratio.toFixed(1)} turns.`);
    if (id !== "marathon" && long && long.minutes >= 180) return t("最长一场，《奥本海默》都放完了。", "The longest session outlasted Oppenheimer.");
    if (id !== "cache-master" && complete && x.cacheRead > io) return t(`回锅 ${amount(x.cacheRead)}，比新炒还多。`, `${amount(x.cacheRead)} reheated. More than fresh.`);
    if (id !== "bug-tamer" && f >= 15 && f >= p * 1.2) return t(`较真词 ${f} 次。不好吃就说。`, `${f} fix phrases. Send it back.`);
    if (p >= 20 && p >= f * 2) return t(`碳基对硅基的礼貌，${p} 次。`, `${p} courtesies from carbon to silicon.`);
    if (id !== "streak" && days >= 21) return t(`连签 ${days} 天，比 flag 活得久。`, `${days} days straight. Outlasting resolutions.`);
    if (id !== "commander" && r.agentShares.length >= 3) return t(`${model.seating}，${r.favoriteAgent?.name} 坐庄。`, `${model.seating}. ${r.favoriteAgent?.name} deals.`);
    if (complete && io && x.output / io >= .25) return t(`${vol.tier}这一单，出锅 ${amount(x.output)} Token。`, `${vol.tier} order. ${amount(x.output)} tokens served.`);
    if (vol.tier && id !== "token-creator") return t(`${vol.tier}共 ${x.sessions} 场，场均 ${amount(Math.round(per))} Token。`, `${vol.tier} · ${amount(Math.round(per))} tokens per session.`);
    if (x.tokens && !complete) return t(`账还没齐，已记下 ${amount(x.tokens)} Token。`, `Partial tab. ${amount(x.tokens)} tokens on the books.`);
    return t(`记到 ${x.sessions} 场，一笔一笔都在。`, `${x.sessions} sessions, line by line.`);
  };
  // Phrase counts describe the whole receipt. They cannot be tied to a time or a model.
  const manager = () => {
    if (x.sessions <= 3) return "";
    if (!known && count) return t(`光是 ${top} 这一道，就记到 ${amount(r.topModels[0].tokens)} Token。`, `${amount(r.topModels[0].tokens)} tokens recorded for ${top} alone.`);
    if (!known && r.favoriteAgent) return t(`菜名没记全，${r.favoriteAgent.name} 收了 ${r.favoriteAgent.sessions} 场。`, `Missing dish names. ${r.favoriteAgent.sessions} sessions at ${r.favoriteAgent.name}.`);
    if (time.same && p >= 10 && f >= 10) return t(`客气词 ${p}，较真词 ${f}，礼数和验收两手抓。`, `${p} courtesies, ${f} fixes. Manners meet quality control.`);
    if (known && days >= 14 && board && count >= 3) return t(`连签 ${days} 天，${count} 款模型，${amount(x.tokens)} Token。董事会开席。`, `${days} days, ${count} models, ${amount(x.tokens)} tokens. Board meeting called.`);
    if (one && days >= 14) return t(`连签 ${days} 天，模型只认 ${top} 这一口锅。`, `${days} days straight. Only ${top} on the menu.`);
    if (known && days >= 14 && count >= 3) return t(`连签 ${days} 天，${count} 款模型上过桌，${top} 领衔。`, `${days} days in a row, ${count} models, led by ${top}.`);
    if (one && x.tokens >= 1e8) return t(`${amount(x.tokens)}全押 ${top}，这叫重仓。`, `All ${amount(x.tokens)} on ${top}. A concentrated position.`);
    if (one && f >= 15 && f >= p * 1.2) return t(`较真词 ${f} 次，账上只认 ${top}。`, `${f} fix phrases. Just ${top} on the bill.`);
    if (one && model.link) return t(`${r.topModels[0].agents.length} 家店，一道 ${top} 吃到底。`, `Several counters, always ${top}.`);
    if (known && p > 0 && p > f * 1.3) return t(`招牌菜是 ${top}，还附送了 ${p} 个客气词。`, `${top}, with ${p} courtesies on the side.`);
    if (complete && x.tokens >= 1e8 && x.sessions < 100) return t("场次不多，场均大场面。", "Few orders. Supersized portions.");
    if (complete && x.tokens < 5e7 && days >= 30) return t(`小口慢喝，连喝 ${days} 天。`, `Small sips, ${days} days in a row.`);
    if (long && long.turns >= 200 && f > p * 1.3) return t(`最长一场 ${long.turns} 轮，较真也有续航。`, `${long.turns} turns. A marathon with standards.`);
    if (complete && x.cacheRead >= x.tokens * .5 && per >= 5e5) return t("一锅老汤，越熬越香。", "A long simmer brings out the flavor.");
    if (complete && io && x.output / io >= .25 && p > f * 1.3 && p >= 5) return t("出锅有分量，客气也给足。", "Generous portions, generous manners.");
    if (known && count >= 2) return t(`${count} 款摆上桌，${top} 夹走了 ${amount(r.topModels[0].tokens)} Token。`, `${count} dishes. ${top} takes ${amount(r.topModels[0].tokens)} tokens.`);
    return one ? t(`这张单从头到尾就一道 ${top}。`, `Only ${top} on this ticket.`) : "";
  };
  const tags = [vol.tier, model.badge === r.persona[lang] ? model.link : model.badge || model.link, usage, paceTag, voice]
    .filter(Boolean).slice(0, 3);
  return { ...vol, model, time, words, ratio, ratioNote, pace, usage, paceTag, voice, per, tags,
    duration: long?.minutes ? spanAside(long.minutes, lang) : "", quote: quote(), manager: manager() };
}

