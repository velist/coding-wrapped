(function () {
  const REPORT = window.__WRAPPED__;
  const QR_URL = "https://github.com/velist/coding-wrapped";
  const state = { page: 0, lang: "zh", posterUrl: "", paperId: 0, hits: 0, unit: 0, spendMode: "model", spendCurrency: "CNY", spendMonth: null };
  try {
    if (localStorage.getItem("coding-wrapped-lang") === "en") state.lang = "en";
  } catch { /* Private browsers can disable storage. */ }

  const phoneEnabled = !window.__HOSTED__ && location.hostname === "127.0.0.1" &&
    new URLSearchParams(location.search).has("token");
  const totals = REPORT.totals;
  const spend = REPORT.spend || {
    currency: "USD", exchangeRateCny: 7.25, priceTableDate: "2026-12", totalUsd: totals.estimatedCostUsd || 0,
    totalCny: (totals.estimatedCostUsd || 0) * 7.25,
    breakdown: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0, total: totals.estimatedCostUsd || 0 },
    cacheSavedUsd: 0, withoutCacheUsd: totals.estimatedCostUsd || 0, pricedTokens: totals.tokens || 0,
    unpriced: { missingModelTokens: REPORT.unattributedTokens || 0, unlistedModelTokens: 0, unsupportedCacheWriteTokens: 0, unlistedModels: [] },
    models: [], categories: [], monthly: Array.from({ length: 12 }, (_, i) => ({ month: i + 1, sessions: 0, tokens: 0, totalUsd: 0, byModelTop: [0, 0, 0], byKind: [0, 0, 0], topModel: "" })), peakMonth: null, effectiveRatePer1MUsd: 0,
  };
  const night = REPORT.latestNight;
  const zhNumbers = new Intl.NumberFormat("zh-CN", { notation: "compact", maximumFractionDigits: 2 });
  const copy = {
    zh: {
      brand: "LOCAL · " + REPORT.year,
      demo: "示例数据",
      kicker: "CODING WRAPPED · AI 账本",
      title: REPORT.year + "，我给 <span class='highlight'>AI</span><br>花了多少钱？",
      sub: "这一年，代码谁写的，最后值多少钱？",
      start: "开始查看",
      privacy: "本机核验 · 原始日志不离开电脑",
      phone: "发到手机看",
      phoneTip: "电脑和手机连同一 Wi-Fi，或让电脑连手机热点。推荐用系统相机或 Google 扫码，在浏览器打开。",
      phoneWaiting: "等待手机连接",
      phoneSent: "档案已发送，等待手机打开",
      phoneOpened: "手机已打开档案",
      phoneDenied: "链接不完整或已过期，请重新扫码",
      phoneOffline: "等待电脑连接 Wi-Fi 或热点",
      phoneStopped: "连不上本机服务，请检查终端是否仍在运行",
      changeIp: "选择电脑的局域网地址",
      phoneHelp: "微信一直转圈？换系统相机重新扫。遇到“附近的设备”或“本地网络”提示，点“继续”并允许。",
      phoneKeep: "终端别关 · 换网后扫新码 · 请勿转发",
      close: "关闭",
      empty: REPORT.year + " 年还没有可核验记录。<br>命令后加 <span class='mono'>--diagnose</span>，检查各来源。",
      lead: REPORT.year + " 年总量",
      books: (n) => "≈ 把《三体》过了 " + n + " 遍",
      bill: (n) => "按公开 API 标准价估算 $" + n,
      favAgent: "主力 Agent",
      late: "最晚记录",
      eggs: "客气词 / 较真词",
      thanks: "客气词",
      push: "较真词",
      burnKicker: "TOKEN LEDGER · 算力账本",
      input: "输入",
      output: "输出",
      cacheRead: "缓存读取",
      cacheWrite: "缓存写入",
      cacheHit: (p) => "缓存命中率 " + p + "%",
      prefKicker: "AGENT MAP · 搭子阵营",
      topModels: "常用模型",
      unknown: "未署名模型",
      noModel: "没有找到带模型名的用量",
      sessions: "场会话",
      sessionTotal: "会话总数",
      rhythmKicker: "24H RHYTHM · 人机曲线",
      streak: "最长连签",
      days: "天",
      busyDay: "最忙的一天",
      busyWeek: "最忙的一周",
      collabKicker: "LANGUAGE · 沟通姿态",
      avgTurns: "平均每场",
      rounds: " 轮",
      marathon: "最长会话",
      personaKicker: REPORT.year + " 年度鉴定 · 核验结果",
      also: "同时解锁",
      verified: String(REPORT.year).replace(/\d/g, (d) => "〇一二三四五六七八九"[d]),
      verified2: totals.sessions ? "已核验" : "待核验",
      posterKicker: "SHARE · 年度花费看板",
      posterTitle: "存一张图，发群里对账",
      download: "保存花费看板 PNG",
      regen: "按当前语言重绘",
      scan: "扫码，查看项目并生成自己的档案",
      coverage: "记录覆盖",
      partial: "部分记录缺少用量或无法读取，这里只展示能核验的 Token。",
      noTokens: "日志没有记下 Token 用量",
      posterNote: "开源项目 · 本机生成 · 原始日志不上传",
      closing: "2026 已归档，明年继续对账",
      starBtn: "去 GitHub 点个 Star",
      copyCmd: "复制命令",
      copied: "已复制",
      hostedHint: "在电脑终端运行，生成自己的年度档案",
      serial: "YEAR ID",
      spendKicker: "ANNUAL AI SPEND · 公开 API 标准价",
      spendTitle: "今年，我给 <span class='highlight'>AI</span> 花了多少钱？<small>（估算）</small>",
      usd: "美元",
      cny: "人民币",
      byModel: "按模型看",
      byKind: "按计费项看",
      modelCost: "模型花费",
      peakMonth: "花费最高月",
      cacheSaved: "靠缓存省下",
      unpriced: "未计价 Token",
      priced: "已按模型计价",
      spendBasis: "按公开 API 标准价，区分输入、输出、缓存读写。不是订阅账单，也不是实际扣款。",
      spendBasisShort: "API 标准价估算",
      priceTable: (date) => "内置价表 " + date,
      spendUnknown: "未署名或暂无内置价表的用量未计入金额",
      noSpend: "没有识别到可计价模型",
    },
    en: {
      brand: "LOCAL · " + REPORT.year,
      demo: "DEMO DATA",
      kicker: "CODING WRAPPED · AI SPEND",
      title: REPORT.year + ", how much did I<br>spend on <span class='highlight'>AI</span>?",
      sub: "Who wrote the code this year, and what did it cost?",
      start: "See the numbers",
      privacy: "Verified locally · raw logs stay on your computer",
      phone: "Send to phone",
      phoneTip: "Use the same Wi-Fi or connect your computer to your phone’s hotspot. Scan with the camera or Google Lens.",
      phoneWaiting: "Waiting for your phone",
      phoneSent: "Dossier sent. Waiting for the phone to open it",
      phoneOpened: "Dossier opened on your phone",
      phoneDenied: "Link incomplete or expired. Scan again.",
      phoneOffline: "Waiting for Wi-Fi or a hotspot",
      phoneStopped: "Cannot reach the local server. Check your terminal.",
      changeIp: "Computer’s LAN address",
      phoneHelp: "WeChat stuck loading? Rescan with your camera. Allow Nearby devices or Local network access when prompted.",
      phoneKeep: "Keep the terminal open · rescan after a network change · keep this link private",
      close: "Close",
      empty: "No verifiable sessions found for " + REPORT.year + ".<br>Run with <span class='mono'>--diagnose</span> to inspect each source.",
      lead: REPORT.year + " total",
      books: (n) => "≈ " + n + " novel-length reads",
      bill: (n) => "Est. public API price $" + n,
      favAgent: "Lead Agent",
      late: "Latest record",
      eggs: "Polite / fix phrases",
      thanks: "Polite phrases",
      push: "Fix phrases",
      burnKicker: "TOKEN LEDGER · COMPUTE",
      input: "Input",
      output: "Output",
      cacheRead: "Cache read",
      cacheWrite: "Cache write",
      cacheHit: (p) => "Cache hit rate " + p + "%",
      prefKicker: "AGENT MAP · YOUR CREW",
      topModels: "Models in use",
      unknown: "Model not attributed",
      noModel: "No attributed token counts",
      sessions: "sessions",
      sessionTotal: "Sessions",
      rhythmKicker: "24H RHYTHM · ACTIVITY CURVE",
      streak: "Longest streak",
      days: "days",
      busyDay: "Busiest day",
      busyWeek: "Busiest week",
      collabKicker: "LANGUAGE · COMMUNICATION",
      avgTurns: "Average per session",
      rounds: " turns",
      marathon: "Longest session",
      personaKicker: REPORT.year + " · ANNUAL VERDICT",
      also: "Also unlocked",
      verified: String(REPORT.year),
      verified2: totals.sessions ? "VERIFIED" : "PENDING",
      posterKicker: "SHARE · ANNUAL SPEND BOARD",
      posterTitle: "Save one board. Compare in the group.",
      download: "Save spend board PNG",
      regen: "Redraw in this language",
      scan: "Scan to see the project and generate yours",
      coverage: "Coverage",
      partial: "Some records were unreadable or missing usage. Only verifiable tokens are shown.",
      noTokens: "No token counts recorded",
      posterNote: "Open source · local generation · no raw logs uploaded",
      closing: "2026 archived. Compare again next year.",
      starBtn: "Star on GitHub",
      copyCmd: "Copy command",
      copied: "Copied",
      hostedHint: "Run in your terminal to generate your annual dossier",
      serial: "YEAR ID",
      spendKicker: "ANNUAL AI SPEND · PUBLIC API RATES",
      spendTitle: "How much did I spend on <span class='highlight'>AI</span>?<small>(estimate)</small>",
      usd: "USD",
      cny: "CNY",
      byModel: "By model",
      byKind: "By billing item",
      modelCost: "Model spend",
      peakMonth: "Peak month",
      cacheSaved: "Saved by cache",
      unpriced: "Unpriced tokens",
      priced: "Priced by model",
      spendBasis: "Estimated offline from public API list prices for input, output and cache fields. Not a subscription invoice or actual charge.",
      spendBasisShort: "Public API estimate",
      priceTable: (date) => "Price table " + date,
      spendUnknown: "Missing model names and models without an embedded price are excluded from the amount",
      noSpend: "No identifiable model with a built-in price",
    },
  };

  if (window.__HOSTED__) {
    copy.zh.privacy = "示例预览 · 真实年度档案请在本机生成";
    copy.en.privacy = "Sample preview · generate the real dossier on your machine";
    copy.zh.brand = "DEMO · " + REPORT.year;
    copy.en.brand = "DEMO · " + REPORT.year;
  }

  const t = () => copy[state.lang];
  const zh = () => state.lang === "zh";
  const say = (cn, en) => zh() ? cn : en;
  const dossierData = () => window.__DOSSIER__[state.lang];
  const fmt = (n) => n.toLocaleString("en-US");
  const shortDate = (s) => s ? s.slice(5).replace("-", ".") : "—";
  const coverage = () => [REPORT.coverageStart, REPORT.coverageEnd].map(shortDate).join(" → ");
  const lateLabel = () => night.at ? night.dateLabel + " · " + night.timeLabel : "—";
  const phraseCounts = () => fmt(REPORT.politeCount) + " / " + fmt(REPORT.pushbackCount);
  const paired = REPORT.pairedDialogue;
  const dialogueLabel = () => say("消息 / Agent 轮次", "Prompts / agent turns");
  const dialogues = () => fmt(totals.prompts) + " / " + fmt(totals.turns);
  const span = (s) => [s.turns ? fmt(s.turns) + say(" 轮", " turns") : "", s.minutes ?
    (s.minutes >= 60 ? Math.floor(s.minutes / 60) + "h" : "") + (s.minutes % 60 ? s.minutes % 60 + "m" : "") : ""].filter(Boolean).join(" · ");
  const fee = () => "$" + money(totals.estimatedCostUsd);
  const mast = (label, title) => `<div class="mast"><div class="kicker">${label}</div><h1>${title}</h1></div>`;
  const note = (text) => text ? `<div class="fine-print">${text}</div>` : "";
  const archiveNote = (cn, en) => `<div class="archive-note"><b>${say("※ 口径说明", "※ DATA NOTE")}</b> ${say(cn, en)}</div>`;
  const stamp = (text) => text ? `<span class="mark">${text}</span>` : "";
  const marks = (list) => `<div class="marks">${list.filter(Boolean).map(stamp).join("")}</div>`;
  const row = (label, value) => `<div class="archive-row"><span>${label}</span><b>${value}</b></div>`;
  const amount = () => totals.tokens ? fmtTokens(totals.tokens) + " Token" : fmt(totals.sessions) + " " + t().sessions;
  const modelName = () => REPORT.topModels[0]?.name || "—";

  function money(n) { return (Math.round((n || 0) * 100) / 100).toLocaleString("en-US"); }
  function spendMoney(usd) { return state.spendCurrency === "CNY" ? "¥" + money(usd * spend.exchangeRateCny) : "$" + money(usd); }
  function spendCny(usd) { return money(usd * spend.exchangeRateCny); }
  function fmtTokens(n) {
    if (zh()) return zhNumbers.format(Math.round(n)).replace(/([万亿])$/, " $1");
    if (n >= 1e9) return (n / 1e9).toFixed(2).replace(/\.?0+$/, "") + "B";
    if (n >= 1e6) return (n / 1e6).toFixed(1).replace(/\.0$/, "") + "M";
    if (n >= 1e3) return (n / 1e3).toFixed(1).replace(/\.0$/, "") + "K";
    return String(Math.round(n));
  }
  function pct(n) { return Math.round((n || 0) * 100); }
  function percent(n) { return n > 0 && !pct(n) ? "&lt;1%" : pct(n) + "%"; }
  function textureSvg(id) {
    return '<svg class="texture" xmlns="http://www.w3.org/2000/svg"><filter id="tx' + id + '"><feTurbulence type="fractalNoise" baseFrequency="0.8" numOctaves="2" seed="11" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 0.42 0 0 0 0 0.38 0 0 0 0 0.3 0 0 0 .36 0"/></filter><rect width="100%" height="100%" filter="url(#tx' + id + ')"/></svg>';
  }
  function qrSvg(text) {
    const factory = window.qrcode;
    const qr = factory(0, "M");
    qr.addData(text); qr.make();
    const n = qr.getModuleCount();
    let path = "";
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (qr.isDark(r, c)) path += "M" + c + " " + r + "h1v1h-1z";
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="-1 -1 ' + (n + 2) + " " + (n + 2) + '" shape-rendering="crispEdges"><rect x="-1" y="-1" width="' + (n + 2) + '" height="' + (n + 2) + '" fill="#FAF7F0"/><path d="' + path + '" fill="#1A1917"/></svg>';
  }
  function chrome() {
    const c = t();
    return '<div class="top"><div class="brand"><span class="dot"></span><span>' + c.brand + '</span></div><div class="ctrls">' +
      (REPORT.demo ? '<span class="badge">' + c.demo + "</span>" : "") +
      '<button class="lang" type="button" data-lang><b>中</b><i>EN</i></button></div></div>';
  }
  function card(inner) {
    return '<div class="dossier" data-dossier><div class="dossier-inner ink">' + inner + "</div></div>";
  }
  function hostedBar() {
    if (!window.__HOSTED__) return "";
    const c = t();
    return '<div class="hosted-bar"><div><div class="hosted-hint">' + c.hostedHint +
      '</div><code>npx @velist/coding-wrapped --lan</code></div><button type="button" data-copy>' + c.copyCmd +
      '</button><a class="star-link" href="' + QR_URL + '" target="_blank" rel="noopener">' + c.starBtn + "</a></div>";
  }
  function serialCode() {
    const date = night.at ? night.dateLabel.replace(".", "") + " · " + night.timeLabel.replace(":", "") : totals.sessions;
    return REPORT.year + " · " + date;
  }
  function item(no, key, value, small) {
    return `<div class="item"><div class="no">${no}</div><div><div class="k">${key}</div>${small ? `<div class="note">${small}</div>` : ""}</div><div class="v"><b>${value}</b></div></div>`;
  }

  function pageCover() {
    const c = t(), agents = REPORT.agentsDetected, empty = !totals.sessions;
    const agentCount = agents.length + say(" 款 Agent", " agents");
    const badges = agents.map((agent) => `<span class="agent-stamp">${agent.label}</span>`).join("");
    const head = row(say("年度编号", "Year ID"), serialCode()) +
      row(say("覆盖时间", "Coverage"), coverage()) +
      row(c.favAgent, REPORT.favoriteAgent?.name || "—") +
      row(c.sessionTotal, fmt(totals.sessions) + " " + c.sessions);
    return card(chrome() + hostedBar() + `<div class="cover-hero">
      <div class="mast"><div class="kicker">${c.kicker}</div><h1>${c.title}</h1>
      <div class="sub"><i></i><span class="lat">${c.sub}</span><i></i></div></div>
      <hr class="rule dbl">
      ${empty ? `<div class="empty">${c.empty}</div>` : `<div class="archive-meta">${head}</div>
      <div class="stamps" tabindex="0">${badges}</div>
      <div class="privacy">● ${c.privacy}</div>`}
      </div>
      <div class="meta-strip"><div class="meta-row"><span>${c.serial} ${serialCode()}</span>
      <span>${say("共 " + pages.length + " 页", pages.length + " pages")}</span></div>
      <button type="button" class="archive-number" data-code aria-label="${say("复制年度编号", "Copy year ID")}">${say("点击编号，复制开场文案", "Tap the year ID to copy an opening line")}</button></div>
      <div class="cover-actions">${empty ? "" : `<button class="cta" type="button" data-start>${c.start}</button>`}
      ${phoneEnabled && !empty ? `<button class="cta phone" type="button" data-phone>${c.phone}</button>` : ""}</div>`);
  }

  function totalUnits() {
    if (!totals.tokens) return [[fmt(totals.sessions), t().sessions]];
    const units = [[fmtTokens(totals.tokens), "TOKEN"]];
    if (totals.booksSanti) units.push(["×" + fmt(totals.booksSanti), say("《三体》", "NOVELS")]);
    units.push([fee(), say("API 估价", "EST. API")]);
    return units;
  }
  function pageSummary() {
    const c = t(), s = dossierData(), fav = REPORT.favoriteAgent, units = totalUnits();
    const [n, unit] = units[state.unit];
    const rows = [
      [c.favAgent, fav ? fav.name : "—", fav ? percent(fav.share) + (totals.tokens ? " Token" : " " + c.sessions) : ""],
      REPORT.topModels.length && [c.topModels, modelName(), s.model.split],
      night.at && [c.late, lateLabel()],
      (totals.prompts || totals.turns) && [dialogueLabel(), dialogues()],
      totals.tokens && [c.sessionTotal, fmt(totals.sessions) + " " + c.sessions, s.per ? say("场均 ", "Avg ") + fmtTokens(Math.round(s.per)) + " Token" : ""],
      (totals.prompts || REPORT.politeCount || REPORT.pushbackCount) && [c.eggs, phraseCounts()],
    ].filter(Boolean).map(([key, value, small], i) => item("0" + (i + 1), key, value, small)).join("");
    return card(chrome() + `<div class="hero"><div class="lead">${c.lead} ${stamp(s.tier)}</div>
      <button class="num" type="button" data-units ${units.length < 2 ? "disabled" : ""}><b data-count class="${n.length >= 7 ? "wide" : ""}">${n}</b><span>${unit}</span></button>
      ${units.length > 1 ? `<div class="tap-hint">${say("点数字换个单位", "Tap the total to switch units")} ↻</div>` : ""}
      <div class="conv">${totals.booksSanti ? c.books(totals.booksSanti) + " · " : ""}${s.quip}</div></div>
      <div class="items">${rows}</div>
      ${s.books ? `<div class="aside">${s.books}</div>` : ""}
      ${totals.tokens ? `<div class="balance">${row(say("离线估价", "Offline estimate"), c.bill(money(totals.estimatedCostUsd)))}
        ${row(say("实际费用", "Actual cost"), say("以服务商账单为准", "See the provider bill"))}</div>` : ""}
      ${totals.tokens ? archiveNote("估价按公开 API 价格离线计算，不构成报销凭证。", "Estimated from public API prices offline. Not an expense claim.") : archiveNote("只展示能从本机日志核验的字段。", "Only fields verifiable from local logs are shown.")}`);
  }

  function pageLeverage() {
    const s = dossierData(), c = t(), ratio = s.ratio;
    const maxLines = Math.min(12, Math.ceil(ratio));
    const strips = Array.from({ length: maxLines }, (_, i) => `<i style="--i:${i};--fill:${Math.min(1, ratio - i)}"></i>`).join("");
    const measured = paired && (paired.prompts !== totals.prompts || paired.turns !== totals.turns);
    const detail = ratio ? `<div class="ledger-counts">${row(say("你的消息", "Your prompts"), fmt(paired.prompts))}${row(say("Agent 轮次", "Agent turns"), fmt(paired.turns))}</div>` : "";
    const longest = REPORT.longestSession;
    const focus = ratio ? "1 : " + (ratio < 0.05 ? "&lt;0.1" : ratio.toFixed(1)) : REPORT.avgTurnsPerSession ? REPORT.avgTurnsPerSession + c.rounds : span(longest);
    return card(chrome() + mast(say("LEVERAGE · 指挥杠杆", "LEVERAGE · COMMAND RATIO"), ratio ? say("你说一句，它跑几轮", "One prompt, how many turns?") : REPORT.avgTurnsPerSession ? c.avgTurns : c.marathon) +
      `<button type="button" class="ratio" data-run ${ratio ? "" : "disabled"}><b>${focus}</b>${ratio ? `<span class="task-strips"><i class="prompt-dot"></i><em>→</em>${strips}${ratio > 12 ? "+" : ""}</span><span class="tap-hint">${say("点一下，重放任务接力", "Tap to replay the task chain")} ↻</span>` : ""}</button>
      ${detail}<div class="quip">${ratio ? s.ratioNote : s.pace}</div>
      <div class="ledger-details">${REPORT.avgTurnsPerSession && ratio ? row(c.avgTurns, REPORT.avgTurnsPerSession + c.rounds) + note(s.pace) : ""}
      ${longest && (longest.turns || longest.minutes) && (ratio || REPORT.avgTurnsPerSession) ? row(c.marathon, span(longest)) + note(s.duration) : ""}</div>
      ${measured && ratio ? note(say("指挥杠杆只统计同时有用户消息和 Agent 轮次的会话。", "The ratio uses sessions with both prompts and agent turns.")) : ""}
      ${archiveNote("时长按首末两笔记录计算，中间的停顿不会被解释。", "Duration spans the first and last records. Pauses are left uninterpreted.")}`);
  }

  function pageLedger() {
    const c = t(), s = dossierData();
    const parts = ["input", "output", "cacheRead", "cacheWrite"];
    const names = zh() ? ["喂给它的背景", "真正写出来的", "复用的上下文", "存进短期记忆"] : ["Fresh context", "Written output", "Reused context", "Warm context"];
    const top = parts.reduce((best, key, i) => totals[key] > totals[parts[best]] ? i : best, 0);
    const share = (i) => percent(totals[parts[i]] / Math.max(1, totals.tokens));
    const grid = parts.map((key, i) => `<button class="metric ledger-metric" type="button" aria-pressed="false" data-swap>
      <span><strong>${c[key]}</strong><small>${names[i]}</small></span><b>${fmtTokens(totals[key])}</b>
      <i style="--fill:${totals[key] / Math.max(1, totals.tokens)}"></i></button>`).join("");
    const read = totals.cacheRead > totals.input + totals.output && !REPORT.tokenDataPartial;
    const big = [say("上下文投喂很足。", "A lot of context went in."), say("输出占据主位。", "Written output took the lead."),
      read ? say("缓存读取比新鲜输入输出还多。", "Cache read beat fresh input and output.") : say("缓存读取还没有超过新鲜输入输出。", "Fresh input and output still lead."),
      say("短期记忆反复被预热。", "Warm context was built repeatedly.")][top];
    const hit = totals.cacheHitRate;
    const familiar = hit >= 0.85 ? say("上下文复用率很高。", "The context was reused heavily.") : hit >= 0.6 ? say("熟悉上下文占了大半。", "Familiar context took most of the share.")
      : hit >= 0.3 ? say("新鲜输入与缓存各有位置。", "Fresh input and cache both show up.") : say("大多数都是新鲜上下文。", "Most of it was fresh context.");
    return card(chrome() + mast(c.burnKicker, say(amount() + "<br>都花在了哪", "Where the tokens went")) + `<div class="metric-grid">${grid}</div>
      <div class="tap-hint">${say("点格子，在技术名和人话之间切换", "Tap a tile to switch between technical and plain language")} ↻</div>
      <div class="callout"><b>${names[top]} ${share(top)}</b> · ${big}${top !== 1 ? `<br>${say("真正写出的输出占 ", "Written output is ")}${+(totals.output / Math.max(1, totals.tokens) * 100).toFixed(1)}%` : ""}</div>
      ${totals.cacheRead || totals.cacheWrite ? row(c.cacheHit(pct(hit)), familiar) : ""}
      ${marks([read ? say("缓存大过新算", "Cache > fresh IO") : s.usage, s.paceTag])}
      ${REPORT.tokenDataPartial ? note(c.partial) : ""}
      ${archiveNote("输入、输出、缓存读写都来自本机日志原始字段，未把未署名模型猜成偏好。", "Input, output and cache fields come from local logs. Unattributed usage stays unattributed.")}`);
  }

  function pageAgents() {
    const c = t(), s = dossierData();
    const bars = REPORT.agentShares.map((agent, i) => {
      const models = REPORT.topModels.filter((model) => model.agents.includes(agent.name)).map((model) => model.name);
      const info = models.length ? say("记录过的模型 · ", "Models seen here · ") + models.join(" · ") : c.noModel;
      return `<details class="share-row"><summary><span class="lab"><b>${String(i + 1).padStart(2, "0")}</b><span>${agent.name}</span><small>${agent.sessions} ${c.sessions}${agent.tokens ? " · " + fmtTokens(agent.tokens) : ""}</small><span class="mono">${agent.tokens || !totals.tokens ? percent(agent.share) : "—"}</span></span><span class="trackbar"><i style="width:${agent.share * 100}%"></i></span></summary><div class="ordered">${info}</div></details>`;
    }).join("");
    const models = REPORT.topModels.map((model, i) => item(String(i + 1).padStart(2, "0"), model.name, fmtTokens(model.tokens), percent(model.share))).join("");
    const unknown = REPORT.unattributedTokens;
    const missing = unknown ? item("—", c.unknown, fmtTokens(unknown), percent(unknown / Math.max(1, totals.tokens))) : "";
    return card(chrome() + mast(c.prefKicker, s.model.headline) + note(s.model.table) + `<div class="rank-nav"><button type="button" data-rank="agents">Agent · ${REPORT.agentShares.length} ↓</button><button type="button" data-rank="models">${c.topModels} · ${REPORT.topModels.length} ↓</button></div>
      <div class="rankings" tabindex="0"><div id="agents">${bars}</div>${note(say("点 Agent，展开它记录过的模型", "Tap an agent to expand its model evidence"))}${totals.sessions > 3 ? marks([REPORT.loyalty[state.lang], s.model.link]) : ""}<div id="models" class="hd"><span>${c.topModels}</span><span>TOKENS</span></div>${s.model.line ? `<div class="model-line">${stamp(s.model.badge)} ${s.model.line}</div>` : ""}${models || note(c.noModel)}${missing}${note(s.model.reuse)}</div>
      ${archiveNote("Agent 是工具来源，模型是每次调用的实际归属。没有写名的用量单独保留。", "Agents are tool sources. Models are attributed per call. Missing names stay separate.")}`);
  }

  function hourText(hour) {
    const n = REPORT.hourly[hour];
    const line = !n ? say("零记录 · 终端安静", "No activity · quiet") : hour === 0 ? say("日期翻页，记录没有停", "Midnight, still active") : hour < 3 ? say("夜间曲线", "After hours")
      : hour === 3 ? say("城市很安静，日志还亮着", "The city is quiet, the log is not") : hour < 6 ? say("天快亮了", "Almost dawn") : hour < 9 ? say("早班时段", "Early hours")
        : hour < 12 ? say("上午协作", "Morning work") : hour < 14 ? say("午间协作", "Midday work") : hour < 18 ? say("下午协作", "Afternoon work")
          : hour < 22 ? say("晚间协作", "Evening work") : say("夜间曲线", "After-hours curve");
    return String(hour).padStart(2, "0") + ":00 · " + (n ? fmt(n) + say(" 条记录 · ", " entries · ") : "") + line;
  }
  function metric(name, value) { return `<div class="metric"><small>${name}</small><b>${value}</b></div>`; }
  function pageRhythm() {
    const c = t(), s = dossierData().time;
    const max = Math.max(1, ...REPORT.hourly);
    const hours = REPORT.hourly.map((n, h) => `<button type="button" data-hour="${h}" aria-label="${hourText(h)}" class="${h <= 5 || h >= 22 ? "hot" : ""}" aria-pressed="${state.hour === h}"><i style="height:${n / max * 100}%"></i></button>`).join("");
    const day = totals.tokens && REPORT.busiestDay, week = totals.tokens && REPORT.busiestWeek;
    const dayText = day ? shortDate(day.date) + (day.sessions ? " · " + day.sessions + say(" 场", " sessions") : "") : "";
    return card(chrome() + mast(c.rhythmKicker, s.peak) + `<div class="hours">${hours}</div><div class="hours-axis mono"><span>00</span><span>06</span><span>12</span><span>18</span><span>24</span></div>
      <div class="hour-focus" aria-live="polite">${hourText(state.hour)}</div>${note(s.gap)}<div class="hero">${night.at ? `<div class="num night-time"><b>${lateLabel()}</b></div><div class="lead">${c.late}</div>` : ""}${note("22:00–06:00 · " + s.share + " · " + s.nightLine)}</div>
      <div class="metric-grid">${metric(c.streak, REPORT.longestStreakDays + " " + c.days)}${day ? metric(c.busyDay, dayText) : ""}${week ? metric(c.busyWeek, zh() ? "第 " + Number(week.label.split("W")[1]) + " 周" : week.label) : ""}${metric(c.coverage, coverage())}</div>
      <div class="aside">${stamp(s.special)} ${s.same ? say("最忙也最晚，记了 ", "Busiest and latest. ") + fmtTokens(day.tokens) + " Token" : s.streak}</div>
      ${!REPORT.demo ? note(zh() ? REPORT.coverageNoteZh : REPORT.coverageNoteEn) : ""}
      ${archiveNote("只记录终端亮起的时间，不替你解释为什么还没睡。", "It records activity time without explaining your sleep schedule.")}`);
  }

  function pageVoice() {
    const c = t(), s = dossierData(), polite = REPORT.politeCount, fix = REPORT.pushbackCount;
    const side = (kind, count, label) => `<button type="button" data-word="${kind}" aria-pressed="false"><b>${fmt(count)}</b><span>${label} ⓘ</span></button>`;
    const frequency = (label, count) => !count || !totals.prompts ? "" : row(label, totals.prompts >= count ? say("约每 " + Math.round(totals.prompts / count) + " 条消息 1 次", "~1 per " + Math.round(totals.prompts / count) + " prompts") : say("每条消息约 " + (count / totals.prompts).toFixed(1) + " 次", "~" + (count / totals.prompts).toFixed(1) + " per prompt"));
    return card(chrome() + mast(c.collabKicker, s.words.title) + `<div class="tug"><div class="tug-counts">${side("polite", polite, c.thanks)}${side("fix", fix, c.push)}</div><div class="rope" style="--balance:${polite + fix ? polite / (polite + fix) * 100 : 50}%"><i></i></div><div class="word-tip" aria-live="polite">${say("点两边数字，查看统计词类", "Tap either count for the word categories")}</div></div><div class="quip">${s.words.verdict}</div><div class="frequencies">${frequency(c.thanks, polite)}${frequency(c.push, fix)}</div>${marks([s.voice])}${archiveNote("只统计词频，不保留原话，也不替你判断情绪。", "Only phrase counts are kept. Original prompts and emotional judgments stay out.")}`);
  }


  function spendLegend() {
    const c = t();
    const items = state.spendMode === "model"
      ? spend.categories
      : [
        { key: "blue", label: c.output, usd: spend.breakdown.output },
        { key: "pink", label: c.input, usd: spend.breakdown.input },
        { key: "green", label: say("缓存读写", "Cache read + write"), usd: spend.breakdown.cacheRead + spend.breakdown.cacheWrite },
      ].filter((item) => item.usd > 0);
    return items.map((item) => `<div class="spend-legend-item"><i class="swatch ${item.key}"></i><span>${item.label}</span><b>${spendMoney(item.usd)}</b><small>${percent(spend.totalUsd ? item.usd / spend.totalUsd : 0)}</small></div>`).join("");
  }

  function pageSpend() {
    const c = t();
    const monthly = spend.monthly || [];
    const max = Math.max(1, ...monthly.map((point) => state.spendMode === "model" ? point.totalUsd : point.byKind.reduce((sum, value) => sum + value, 0)));
    const initialMonth = state.spendMonth == null ? (spend.peakMonth ? spend.peakMonth - 1 : 0) : state.spendMonth;
    const focusIndex = Math.min(monthly.length - 1, Math.max(0, initialMonth));
    state.spendMonth = focusIndex;
    const chart = monthly.map((point, index) => {
      const values = state.spendMode === "model" ? point.byModelTop : point.byKind;
      const total = values.reduce((sum, value) => sum + value, 0);
      const height = total ? Math.max(2, total / max * 100) : 1.5;
      const bars = values.map((value, barIndex) => `<i class="bar-segment ${["blue", "pink", "green"][barIndex]}" style="height:${total ? value / total * 100 : 0}%"></i>`).join("");
      return `<button class="spend-col ${index === focusIndex ? "focus" : ""}" type="button" data-spend-month="${index}" aria-label="${point.month} ${say("月，估算 ", "month, estimated ")}${spendMoney(point.totalUsd)}" aria-pressed="${index === focusIndex}"><span class="spend-col-bg"></span><span class="spend-stack" style="height:${height}%">${bars}</span><b>${point.month}${zh() ? "月" : ""}</b></button>`;
    }).join("");
    const point = monthly[focusIndex] || { month: 0, totalUsd: 0, sessions: 0, tokens: 0, topModel: "" };
    const unknown = (spend.unpriced?.missingModelTokens || 0) + (spend.unpriced?.unlistedModelTokens || 0) + (spend.unpriced?.unsupportedCacheWriteTokens || 0);
    const unknownNote = unknown ? `<div class="spend-warning"><b>${fmtTokens(unknown)} ${c.unpriced}</b><span>${c.spendUnknown}</span></div>` : "";
    const models = (spend.models || []).slice(0, 4).map((model, index) => `<div class="spend-model-row"><span class="rank-dot ${["blue", "pink", "green"][Math.min(index, 2)]}">${String(index + 1).padStart(2, "0")}</span><span class="spend-model-name">${model.name}<small>${model.agents.join(" · ")}</small></span><b>${spendMoney(model.usd)}</b></div>`).join("");
    return card(chrome() + `<div class="spend-head"><div class="kicker">${c.spendKicker}</div><h1>${c.spendTitle}</h1><button class="spend-total" type="button" data-spend-currency aria-label="${say("切换美元和人民币", "Switch USD and CNY")}"><span>${state.spendCurrency === "CNY" ? "¥" : "$"}</span><b>${money(state.spendCurrency === "CNY" ? spend.totalCny : spend.totalUsd)}</b><small>${state.spendCurrency === "CNY" ? c.cny : c.usd} · ${c.spendBasisShort}</small></button></div>
      <div class="spend-switch"><button type="button" data-spend-mode="model" aria-pressed="${state.spendMode === "model"}">${c.byModel}</button><button type="button" data-spend-mode="kind" aria-pressed="${state.spendMode === "kind"}">${c.byKind}</button></div>
      <div class="spend-legend">${spendLegend()}</div>
      <div class="spend-chart" aria-label="${say("1 到 12 月花费堆叠柱状图", "Monthly spend stacked bar chart")}"><div class="spend-gridline g1"></div><div class="spend-gridline g2"></div><div class="spend-gridline g3"></div><div class="spend-columns">${chart}</div></div>
      <div class="spend-focus"><b>${point.month}${zh() ? "月" : ""} · ${spendMoney(point.totalUsd)}</b><span>${point.sessions} ${c.sessions}${point.topModel ? " · " + point.topModel : ""}</span></div>
      <div class="spend-stats">${metric(c.cacheSaved, spendMoney(spend.cacheSavedUsd))}${metric(c.peakMonth, spend.peakMonth ? spend.peakMonth + (zh() ? "月" : "") : "—")}${metric(c.priced, fmtTokens(spend.pricedTokens))}</div>
      ${unknownNote}<div class="spend-models"><div class="spend-section-label">${c.modelCost}</div>${models || `<div class="empty">${c.noSpend}</div>`}</div>
      <div class="spend-badge"><span>${REPORT.persona[state.lang]}</span><b>${dossierData().quote || c.sub}</b></div>
      ${archiveNote(c.spendBasis + " " + c.priceTable(spend.priceTableDate) + " · 1 USD = " + spend.exchangeRateCny + " CNY", c.spendBasis + " " + c.priceTable(spend.priceTableDate) + " · 1 USD = " + spend.exchangeRateCny + " CNY")}`);
  }

  function pagePersona() {
    const c = t(), s = dossierData(), p = REPORT.persona;
    const extras = (p.also || []).map((value, i) => `<button type="button" data-also="${i}" aria-expanded="false">${value[state.lang]} ＋</button>`).join("");
    return card(chrome() + `<div class="kicker title-kicker">${c.personaKicker}</div><div class="persona-block"><h2>${p[state.lang]}</h2><button class="stamp thud" type="button" aria-label="${say("再次核验", "Verify again")}" data-stamp><span><b>${c.verified}</b><b>${c.verified2}</b></span></button></div>
      <p class="persona-line">${zh() ? p.zhLine.replace("。", "。<br>") : p.enLine}</p><div class="written"><span>${say("年度一句话对账", "ANNUAL LINE")}</span>${s.quote}</div>${marks(s.tags)}${extras ? `<div class="also">${c.also} ${extras}</div>` : ""}
      <div class="archive-proof">${row(c.favAgent, REPORT.favoriteAgent?.name || "—") + row(c.lead, amount()) + (night.at && p.id !== "night-resident" ? row(c.late, lateLabel()) : row(c.sessionTotal, fmt(totals.sessions)))}</div>${s.manager ? `<div class="aside">${s.manager}</div>` : ""}${projectFooter()}${archiveNote("称号只看本机日志，不评价人。", "The title describes the local log, not the person.")}`);
  }
  function projectFooter() {
    const c = t();
    return `<div class="foot"><div class="qr">${qrSvg(QR_URL)}</div><div><div class="scan">${c.scan}</div><div class="priv"><b>●</b> ${c.posterNote}</div></div></div>`;
  }
  function pagePoster() {
    const c = t();
    return card(chrome() + hostedBar() + mast(c.posterKicker, c.posterTitle) + `<div class="card-preview"><img id="posterPreview" class="poster-preview" alt="${say("年度花费看板预览", "Annual spend board preview")}" draggable="false"></div><div class="actions"><button class="primary" type="button" id="downloadPoster">${c.download}</button><a class="star-link" href="${QR_URL}" target="_blank" rel="noopener">${c.starBtn}</a></div><div class="actions"><button type="button" id="redrawPoster">${c.regen}</button></div>${archiveNote("2026 已记录，明年继续对账。", "2026 recorded. Compare again next year.")}`);
  }

  const pages = totals.sessions ? [pageCover, pageSummary,
    totals.tokens && pageLedger,
    (dossierData().ratio || REPORT.avgTurnsPerSession || REPORT.longestSession?.minutes || REPORT.longestSession?.turns) && pageLeverage,
    REPORT.agentShares.length && pageAgents, REPORT.hourly.some(Boolean) && pageRhythm,
    (REPORT.politeCount || REPORT.pushbackCount) && pageVoice, pageSpend, pagePoster].filter(Boolean) : [pageCover];
  state.hour = dossierData().time.h;

  function render() {
    document.body.classList.toggle("en", !zh());
    document.body.classList.toggle("hosted", !!window.__HOSTED__);
    document.documentElement.lang = zh() ? "zh-CN" : "en";
    const track = document.getElementById("track");
    state.paperId = 0;
    track.innerHTML = pages.map((fn) => `<section class="page ${fn.name.slice(4).toLowerCase()}">${fn()}</section>`).join("");
    document.querySelector(".nav").hidden = pages.length === 1;
    document.getElementById("dots").innerHTML = pages.map((_, i) => `<button type="button" data-jump="${i}" aria-label="${say("第 ", "Page ")}${i + 1}${say(" 页", "")}"></button>`).join("");
    bind();
    go(state.page);
  }
  function go(n) {
    state.page = Math.max(0, Math.min(pages.length - 1, n));
    const track = document.getElementById("track");
    track.style.transform = "translateY(" + (-state.page * 100) + "%)";
    [...track.children].forEach((el, i) => { el.inert = i !== state.page; el.classList.toggle("active", i === state.page); });
    document.querySelectorAll("[data-jump]").forEach((dot, i) => { dot.classList.toggle("on", i === state.page); dot.setAttribute("aria-current", i === state.page ? "page" : "false"); });
    const show = pages[state.page];
    if (show === pagePoster) drawPoster();
    if (show === pageSummary && !state.counted) { state.counted = true; animateCounts(); }
    if (show === pageLeverage) runLeverage();
  }
  function toast(message) {
    let box = document.querySelector(".toast");
    if (!box) { box = document.createElement("div"); box.className = "toast"; box.setAttribute("role", "status"); document.body.append(box); }
    box.textContent = message; clearTimeout(state.toastTimer); state.toastTimer = setTimeout(() => box.remove(), 2400);
  }
  function runLeverage() {
    document.querySelectorAll(".task-strips i").forEach((strip, i) => {
      if (strip.animate && !matchMedia("(prefers-reduced-motion: reduce)").matches) strip.animate([{ opacity: 0, transform: "translateY(-12px)" }, { opacity: 1, transform: "none" }], { duration: 240, delay: i * 110, fill: "backwards" });
    });
  }
  function openNote(index) {
    const p = REPORT.persona.also[index];
    const box = document.createElement("dialog");
    box.className = "phone-card award";
    box.innerHTML = `<form method="dialog"><h2>${p[state.lang]}</h2><button aria-label="${t().close}">×</button></form><p></p>`;
    box.querySelector("p").textContent = zh() ? p.zhLine : p.enLine;
    document.body.append(box); box.addEventListener("close", () => box.remove()); box.showModal();
  }
  function openPhone() {
    const c = t();
    const dialog = document.createElement("dialog");
    dialog.className = "phone-card"; dialog.setAttribute("aria-label", c.phone);
    dialog.innerHTML = '<form method="dialog"><h2>' + c.phone + '</h2><button aria-label="' + c.close + '">×</button></form><p>' + c.phoneTip + '</p><div class="phone-qr" hidden></div><strong role="status"></strong><label hidden>' + c.changeIp + '<select></select></label><a class="mono" hidden></a><p>' + c.phoneHelp + '</p><p class="phone-keep">' + c.phoneKeep + "</p>";
    const select = dialog.querySelector("select"), link = dialog.querySelector("a"), qr = dialog.querySelector(".phone-qr"), status = dialog.querySelector("strong");
    const endpoint = new URL("/lan-status", location.href); endpoint.search = location.search;
    const messages = { sent: c.phoneSent, opened: c.phoneOpened, denied: c.phoneDenied };
    let chosenIp, lastRequest, timer;
    function update() {
      const ip = select.value; qr.hidden = link.hidden = !ip;
      if (!ip) { link.removeAttribute("href"); qr.replaceChildren(); status.textContent = c.phoneOffline; return; }
      const url = new URL(location.href); url.hostname = ip;
      if (link.href !== url.href) { link.href = link.textContent = url.href; qr.innerHTML = qrSvg(url.href); }
      status.textContent = lastRequest && lastRequest.address === ip ? messages[lastRequest.result] : c.phoneWaiting;
    }
    async function refresh() {
      try {
        const response = await fetch(endpoint, { cache: "no-store" }); if (!response.ok) throw new Error("LAN unavailable");
        const data = await response.json(), ips = data.addresses;
        if (ips.length !== select.length || ips.some((ip, i) => select.options[i].value !== ip)) { select.replaceChildren(...ips.map((ip) => new Option(ip, ip))); select.value = ips.includes(chosenIp) ? chosenIp : ips[0] || ""; }
        select.parentElement.hidden = ips.length < 2; lastRequest = data.lastRequest; update();
      } catch { qr.hidden = link.hidden = select.parentElement.hidden = true; status.textContent = c.phoneStopped; }
      if (dialog.open) timer = setTimeout(refresh, 1500);
    }
    select.addEventListener("change", () => { chosenIp = select.value; update(); });
    dialog.addEventListener("close", () => { clearTimeout(timer); dialog.remove(); }); document.body.append(dialog); dialog.showModal(); refresh();
  }
  function archiveCopy() {
    const line = REPORT.persona[state.lang] + " · " + (dossierData().quote || say("日志已核验。", "The log was verified."));
    navigator.clipboard?.writeText(line).then(() => toast(say("开场对账文案已复制", "Opening line copied"))).catch(() => toast(line));
  }
  function toggleLang() { state.lang = state.lang === "zh" ? "en" : "zh"; try { localStorage.setItem("coding-wrapped-lang", state.lang); } catch { /* Session only. */ } render(); }
  function animateCounts() {
    document.querySelectorAll("[data-count]").forEach((el) => {
      const parts = el.textContent.match(/^(\d+(?:\.(\d+))?)(.*)$/); if (!parts) return;
      const target = Number(parts[1]), precision = (parts[2] || "").length, start = performance.now();
      const tick = (now) => { const p = Math.min(1, (now - start) / 900); if (!el.isConnected) return; el.textContent = (target * (1 - Math.pow(1 - p, 3))).toFixed(precision) + parts[3]; if (p < 1) requestAnimationFrame(tick); };
      requestAnimationFrame(tick);
    });
  }
  function drawQr(ctx, x, y, size) {
    const factory = window.qrcode, qr = factory(0, "M"); qr.addData(QR_URL); qr.make(); const n = qr.getModuleCount(), cell = size / (n + 2);
    ctx.fillStyle = "#F7F4EB"; ctx.fillRect(x, y, size, size); ctx.fillStyle = "#1A1917";
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (qr.isDark(r, c)) ctx.fillRect(x + (c + 1) * cell, y + (r + 1) * cell, cell, cell);
  }
  function roundedRect(ctx, x, y, w, h, radius) { ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x, y, w, h, radius) : (ctx.rect(x, y, w, h)); ctx.closePath(); }
  function drawPoster() {
    const canvas = document.createElement("canvas"); canvas.width = 1080; canvas.height = 1920;
    const ctx = canvas.getContext("2d"), c = t(), s = dossierData();
    const ink = "#141413", muted = "#5C5A52", bg = "#F6F4EE", yellow = "#FFE14D", pale = "#FBF2C4";
    const colors = ["#367BF5", "#F264A9", "#3AD06E"];
    ctx.fillStyle = bg; ctx.fillRect(0, 0, canvas.width, canvas.height);
    function print(text, x, y, font, color = ink, align = "left", maxWidth = 980) { ctx.fillStyle = color; ctx.font = font; ctx.textAlign = align; ctx.fillText(text, x, y, maxWidth); }
    function line(y, color = "#D6D2C7", width = 2) { ctx.strokeStyle = color; ctx.lineWidth = width; ctx.beginPath(); ctx.moveTo(70, y); ctx.lineTo(1010, y); ctx.stroke(); }
    function round(x, y, w, h, radius = 12, fill = null, stroke = null, width = 2) { ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x, y, w, h, radius) : ctx.rect(x, y, w, h); ctx.closePath(); if (fill) { ctx.fillStyle = fill; ctx.fill(); } if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = width; ctx.stroke(); } }
    function tag(text, x, y, fill = yellow, angle = -0.05) { ctx.save(); ctx.translate(x, y); ctx.rotate(angle); ctx.font = "900 28px sans-serif"; const w = ctx.measureText(text).width + 28; round(-w / 2, -25, w, 48, 5, fill, ink, 3); print(text, 0, 10, "900 28px sans-serif", ink, "center"); ctx.restore(); }
    function fmtLarge(n) { return money(n); }
    const totalCny = spend.totalCny || spend.totalUsd * spend.exchangeRateCny;
    print(REPORT.year + "，我给", 70, 126, "900 61px sans-serif");
    ctx.font = "900 61px sans-serif"; const aiX = 70 + ctx.measureText(REPORT.year + "，我给").width + 10;
    ctx.fillStyle = yellow; ctx.fillRect(aiX - 6, 75, 94, 62); print("AI", aiX, 126, "900 61px sans-serif");
    print("花了多少钱？", aiX + 105, 126, "900 61px sans-serif");
    print("（估算）", 72, 185, "700 30px sans-serif", muted);
    round(826, 82, 175, 116, 14, "#FFFFFF", ink, 3); print(REPORT.persona[state.lang], 914, 132, "900 24px sans-serif", ink, "center", 155); print("ANNUAL VERDICT", 914, 170, "700 13px monospace", muted, "center", 155);
    print("PUBLIC API LIST PRICES · LOCAL ONLY", 70, 244, "700 18px monospace", muted);
    print("¥", 68, 430, "900 57px sans-serif"); print(fmtLarge(totalCny), 124, 430, "900 168px sans-serif", ink, "left", 850);
    print("≈ $" + money(spend.totalUsd) + " USD", 76, 486, "700 25px monospace", muted);
    const cats = spend.categories?.length ? spend.categories : [{ key: "blue", label: c.output, usd: spend.breakdown.output }, { key: "pink", label: c.input, usd: spend.breakdown.input }, { key: "green", label: say("缓存读写", "Cache read + write"), usd: spend.breakdown.cacheRead + spend.breakdown.cacheWrite }];
    cats.forEach((cat, i) => { const x = 70 + i * 315; ctx.fillStyle = colors[i]; round(x, 555, 25, 25, 5, colors[i], ink, 3); print(cat.label, x + 38, 578, "700 24px sans-serif", ink, "left", 260); print(spendMoney(cat.usd), x + 38, 620, "900 32px monospace"); });
    line(688, ink, 3);
    print("MONTHLY SPEND", 70, 735, "900 24px monospace", muted); print("1月", 1010, 735, "700 22px sans-serif", muted, "right");
    const chart = spend.monthly || []; const max = Math.max(1, ...chart.map((p) => p.totalUsd)); const chartTop = 805, chartBottom = 1175, chartHeight = chartBottom - chartTop, slot = 940 / 12;
    [0.25, 0.5, 0.75, 1].forEach((ratio) => line(chartBottom - chartHeight * ratio, "#E2DFD5", 2));
    chart.forEach((point, index) => {
      const x = 70 + index * slot, w = 42, total = point.byModelTop.reduce((a, b) => a + b, 0), h = total ? total / max * chartHeight : 2, y = chartBottom - h;
      if (point.month === spend.peakMonth) { ctx.fillStyle = pale; ctx.fillRect(x - 18, chartTop - 25, slot, chartHeight + 70); tag(spendMoney(point.totalUsd), x + w / 2, y - 20, yellow, -0.07); }
      let cursor = chartBottom;
      point.byModelTop.forEach((value, i) => { const part = total ? value / total * h : 0; cursor -= part; ctx.fillStyle = colors[i]; ctx.fillRect(x, cursor, w, part); ctx.strokeStyle = ink; ctx.lineWidth = 3; ctx.strokeRect(x, cursor, w, part); });
      print(String(point.month) + (zh() ? "月" : ""), x + w / 2, 1222, "700 22px sans-serif", point.month === spend.peakMonth ? ink : muted, "center");
      if (point.month === spend.peakMonth) line(1238, ink, 4);
    });
    line(1175, ink, 3);
    print((spend.peakMonth || "—") + (zh() ? "月是全年峰值" : " was the peak month"), 70, 1294, "900 31px sans-serif");
    print(s.quote || c.sub, 70, 1340, "700 25px sans-serif", muted, "left", 940);
    const statCards = [[c.cacheSaved, spendMoney(spend.cacheSavedUsd)], [c.priced, fmtTokens(spend.pricedTokens)], [c.sessions, fmt(totals.sessions)]];
    statCards.forEach(([label, value], i) => { const x = 70 + i * 315; round(x, 1410, 285, 108, 10, "#FFFFFF", ink, 3); print(label, x + 18, 1443, "700 18px sans-serif", muted); print(value, x + 18, 1490, "900 34px monospace"); });
    const unknown = (spend.unpriced?.missingModelTokens || 0) + (spend.unpriced?.unlistedModelTokens || 0) + (spend.unpriced?.unsupportedCacheWriteTokens || 0);
    if (unknown) { round(70, 1558, 940, 63, 8, "#E8E5DC", ink, 2); print(fmtTokens(unknown) + " " + c.unpriced + " · " + c.spendUnknown, 90, 1598, "700 19px sans-serif", ink, "left", 900); }
    line(1660, ink, 3);
    print(c.spendBasis, 70, 1710, "22px sans-serif", muted, "left", 930); print(c.priceTable(spend.priceTableDate) + " · 1 USD = " + spend.exchangeRateCny + " CNY", 70, 1750, "20px monospace", muted);
    drawQr(ctx, 70, 1780, 90); print("coding-wrapped", 188, 1815, "900 26px sans-serif"); print("本机生成 · 原始日志不上传", 188, 1850, "20px sans-serif", muted);
    state.posterUrl = canvas.toDataURL("image/png"); document.getElementById("posterPreview").src = state.posterUrl; window.__POSTER_DATA_URL__ = state.posterUrl;
  }

  function downloadPoster() { if (!state.posterUrl) drawPoster(); const a = document.createElement("a"); a.href = state.posterUrl; a.download = "coding-wrapped-" + REPORT.year + "-" + state.lang + ".png"; a.click(); }
  function bind() {
    const click = (selector, fn) => document.querySelectorAll(selector).forEach((el) => el.addEventListener("click", () => fn(el)));
    click("[data-phone]", openPhone); click("[data-jump]", (el) => go(Number(el.dataset.jump))); click("[data-start]", () => go(1)); click("[data-lang]", toggleLang);
    click("[data-code]", archiveCopy); click("[data-units]", (el) => { const units = totalUnits(); state.unit = (state.unit + 1) % units.length; const [n, unit] = units[state.unit]; el.querySelector("b").outerHTML = `<b data-count class="${n.length >= 7 ? "wide" : ""}">${n}</b>`; el.querySelector("span").textContent = unit; });
    click("[data-run]", runLeverage); click("[data-swap]", (el) => el.setAttribute("aria-pressed", el.getAttribute("aria-pressed") !== "true")); click("[data-hour]", (el) => { state.hour = Number(el.dataset.hour); document.querySelectorAll("[data-hour]").forEach((button) => button.setAttribute("aria-pressed", button === el)); document.querySelector(".hour-focus").textContent = hourText(state.hour); });
    click("[data-word]", (el) => { document.querySelectorAll("[data-word]").forEach((button) => button.setAttribute("aria-pressed", button === el)); document.querySelector(".word-tip").textContent = el.dataset.word === "polite" ? say("统计“谢谢”“辛苦了”“麻烦你”等词类", "Counts words such as thanks, please and thank you") : say("统计“不对”“报错”“重来”等词类", "Counts words such as fix, error and try again"); });
    click("[data-spend-mode]", (el) => { state.spendMode = el.dataset.spendMode; render(); });
    click("[data-spend-currency]", () => { state.spendCurrency = state.spendCurrency === "CNY" ? "USD" : "CNY"; render(); });
    click("[data-spend-month]", (el) => { state.spendMonth = Number(el.dataset.spendMonth); render(); });
    click("[data-stamp]", (el) => { const angles = [-12, -7, -16, -4]; const angle = angles[state.hits % angles.length]; el.style.transform = "rotate(" + angle + "deg)"; el.animate?.([{ transform: "scale(1.4) rotate(-2deg)", opacity: .1 }, { transform: el.style.transform, opacity: 1 }], { duration: 320, easing: "cubic-bezier(.2,1.4,.3,1)" }); if (++state.hits % 3 === 0) toast(say("核验章已经生效，重复盖章不会改历史日志。", "The verdict is already verified. More stamps cannot change the log.")); });
    click("[data-also]", (el) => openNote(el.dataset.also)); click("[data-rank]", (el) => { const target = document.getElementById(el.dataset.rank); target?.parentElement?.scrollTo({ top: target.offsetTop, behavior: "smooth" }); });
    click("[data-copy]", async (button) => { const command = button.closest(".hosted-bar").querySelector("code"); try { await navigator.clipboard.writeText(command.textContent); button.textContent = t().copied; } catch { window.getSelection().selectAllChildren(command); } });
    click("#downloadPoster", downloadPoster); click("#redrawPoster", () => { drawPoster(); toast(say("已按当前语言重绘鉴定卡。", "Redrawn in this language.")); });
  }
  document.getElementById("prev").addEventListener("click", () => go(state.page - 1)); document.getElementById("next").addEventListener("click", () => go(state.page + 1));
  window.addEventListener("keydown", (event) => { if (document.querySelector("dialog[open]") || event.target.closest?.(".rankings")) return; if (["ArrowDown", "ArrowRight", "PageDown"].includes(event.key)) go(state.page + 1); if (["ArrowUp", "ArrowLeft", "PageUp"].includes(event.key)) go(state.page - 1); });
  let startY = null; const viewport = document.getElementById("viewport");
  function canScroll(target) { const list = target.closest(".rankings,.dossier-inner"); return list && list.scrollHeight > list.clientHeight; }
  viewport.addEventListener("touchstart", (event) => { startY = canScroll(event.target) ? null : event.touches[0].clientY; }, { passive: true });
  viewport.addEventListener("touchend", (event) => { if (startY == null) return; const dy = event.changedTouches[0].clientY - startY; startY = null; if (dy < -40) go(state.page + 1); if (dy > 40) go(state.page - 1); });
  let dragY = null; viewport.addEventListener("pointerdown", (event) => { dragY = event.pointerType === "touch" || canScroll(event.target) ? null : event.clientY; });
  viewport.addEventListener("pointerup", (event) => { if (dragY == null) return; const dy = event.clientY - dragY; dragY = null; if (dy < -50) go(state.page + 1); if (dy > 50) go(state.page - 1); });
  window.addEventListener("resize", () => {});
  render();
  if (document.body.hasAttribute("data-phone-view") && location.protocol === "http:" && location.search) requestAnimationFrame(() => requestAnimationFrame(() => { fetch("/lan-ready" + location.search, { method: "POST", cache: "no-store" }).catch(() => {}); }));
})();
