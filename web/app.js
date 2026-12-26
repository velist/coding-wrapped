(function () {
  const REPORT = window.__WRAPPED__;
  const QR_URL = "https://github.com/velist/coding-wrapped";
  const state = {
    page: 0,
    lang: "zh",
    posterUrl: "",
  };
  try {
    if (localStorage.getItem("coding-wrapped-lang") === "en") state.lang = "en";
  } catch { /* Private browsers can disable storage. */ }
  const phoneEnabled = !window.__HOSTED__ && location.hostname === "127.0.0.1" &&
    new URLSearchParams(location.search).has("token");

  const totals = REPORT.totals;
  const night = REPORT.latestNight;
  const zhNumbers = new Intl.NumberFormat("zh-CN", { notation: "compact", maximumFractionDigits: 2 });
  const copy = {
    zh: {
      brand: "LOCAL · " + REPORT.year,
      demo: "示例数据",
      kicker: "ANNUAL RECEIPT · 年度小票",
      title: REPORT.year + "<br>Coding 年度小票",
      sub: "你下单，AI 出餐｜全年流水，对个账",
      start: "打印小票",
      privacy: "本机现打 · 原始日志不出这台电脑",
      phone: "打到手机上",
      phoneTip: "同一 Wi-Fi，或电脑连手机热点。推荐用系统相机或 Google 扫码，在浏览器打开。",
      phoneWaiting: "等待手机连接",
      phoneSent: "小票已发送，等待手机打开",
      phoneOpened: "手机已打开小票",
      phoneDenied: "链接不完整或过期，请重新扫码",
      phoneOffline: "等待电脑连接 Wi-Fi 或热点",
      phoneStopped: "连不上本机服务，请检查终端是否在运行",
      changeIp: "选择电脑的 Wi-Fi 地址",
      phoneHelp: "微信一直转圈？换系统相机重新扫。遇到「附近的设备」或「本地网络」提示，点「继续」并允许。",
      phoneKeep: "终端别关 · 换网后扫新码 · 请勿转发",
      close: "关闭",
      empty: REPORT.year + " 年的小票还是空白。<br>命令后加 <span class='mono'>--diagnose</span>，看看哪路日志没读到。",
      lead: REPORT.year + " 合计",
      books: (n) => "≈ 把《三体》过了 " + n + " 遍",
      bill: (n) => "按 API 价估算 $" + n,

      favAgent: "主场 Agent",

      late: "最晚一单",

      eggs: "客气词 / 较真词",

      thanks: "客气词",
      push: "较真词",

      burnKicker: "TOKEN BURN · 后厨明细",

      input: "输入",
      output: "输出",
      cacheRead: "缓存读取",
      cacheWrite: "缓存写入",
      cacheHit: (p) => "缓存命中率 " + p + "%",

      prefKicker: "PREFERENCES · 常去哪家",

      topModels: "招牌菜（模型）",
      unknown: "未标明模型",
      noModel: "没找到带模型名的用量",
      sessions: "场会话",
      sessionTotal: "会话总数",
      rhythmKicker: "RHYTHM · 营业时间",

      streak: "最长连签",
      days: "天",
      busyDay: "最忙的一天",
      busyWeek: "最忙的一周",
      collabKicker: "PAIRING · 嘴上功夫",

      avgTurns: "平均每场",
      rounds: " 轮",
      marathon: "最长一场",

      personaKicker: REPORT.year + " 年度称号 · 本单备注",
      also: "还解锁了",
      verified: String(REPORT.year).replace(/\d/g, (d) => "〇一二三四五六七八九"[d]),
      verified2: totals.sessions ? "已对账" : "待对账",
      posterKicker: "SHARE · 存根联",
      posterTitle: "撕下存根，发群里对账",
      download: "保存存根 PNG",
      regen: "按当前语言重印",
      scan: "扫码，打印你自己的小票",
      coverage: "记录覆盖",
      partial: "有些记录没写用量或读不出来，这里只算读得到的部分。",
      noTokens: "日志里没记下 Token 用量",
      posterNote: "GitHub 开源项目 · 本地离线运行",
      closing: "谢谢惠顾，明年再来对账",
      starBtn: "去 GitHub 点个 Star",
      copyCmd: "复制命令",
      copied: "已复制",
      hostedHint: "在电脑终端运行，打印自己的小票",

      serial: "NO.",
    },
    en: {
      brand: "LOCAL · " + REPORT.year,
      demo: "DEMO DATA",
      kicker: "ANNUAL RECEIPT · YEAR IN REVIEW",
      title: REPORT.year + " Coding Agent<br>Wrapped",
      sub: "You order, AI cooks.",
      start: "Print receipt",
      privacy: "Generated locally · raw logs stay on your computer",
      phone: "Send to phone",
      phoneTip: "Use the same Wi-Fi or connect your computer to your phone’s hotspot. Scan with the camera or Google Lens.",
      phoneWaiting: "Waiting for your phone",
      phoneSent: "Sent. Waiting for the receipt to open",
      phoneOpened: "Receipt opened on your phone",
      phoneDenied: "Link incomplete or expired. Scan again.",
      phoneOffline: "Waiting for Wi-Fi or a hotspot",
      phoneStopped: "Cannot reach the server. Check your terminal.",
      changeIp: "Computer’s Wi-Fi address",
      phoneHelp: "WeChat stuck loading? Rescan with your camera. Allow Nearby devices or Local network access when prompted.",
      phoneKeep: "Keep the terminal open. Rescan after a network change. Keep this link private.",
      close: "Close",
      empty: "No local sessions found for " + REPORT.year + ".<br>Run with <span class='mono'>--diagnose</span> to check each source.",
      lead: REPORT.year + " total",
      books: (n) => "≈ " + n + " novel-length reads",
      bill: (n) => "Est. API cost $" + n,

      favAgent: "Top agent",

      late: "Last night order",

      eggs: "Polite / fix phrases",

      thanks: "Polite phrases",
      push: "Fix / error phrases",

      burnKicker: "TOKENS · BACK OF HOUSE",

      input: "Input",
      output: "Output",
      cacheRead: "Cache read",
      cacheWrite: "Cache write",
      cacheHit: (p) => "Cache hit rate " + p + "%",

      prefKicker: "PREFERENCES · THE TABLE",

      topModels: "Models",
      unknown: "Model not recorded",
      noModel: "No attributed token counts",
      sessions: "sessions",
      sessionTotal: "Sessions",
      rhythmKicker: "RHYTHM · OPENING HOURS",

      streak: "Longest streak",
      days: "days",
      busyDay: "Busiest day",
      busyWeek: "Busiest week",
      collabKicker: "PAIRING · TABLE TALK",

      avgTurns: "Avg turns / session",
      rounds: " turns",
      marathon: "Longest session",

      personaKicker: REPORT.year + " · YOUR TITLE",
      also: "Also earned",
      verified: String(REPORT.year),
      verified2: totals.sessions ? "TALLIED" : "BLANK",
      posterKicker: "SHARE · RECEIPT STUB",
      posterTitle: "Tear off and share",
      download: "Save stub PNG",
      regen: "Reprint in this language",
      scan: "Scan to print your own receipt",
      coverage: "Coverage",
      partial: "Some records were unreadable or missing usage. Totals include only reported tokens.",
      noTokens: "No token counts recorded",
      posterNote: "Open source · Runs locally · Summary only",
      closing: "Thanks for stopping by. See you next year.",
      starBtn: "Star on GitHub",
      copyCmd: "Copy command",
      copied: "Copied",
      hostedHint: "Run in your terminal to print your receipt",

      serial: "NO.",
    },
  };

  if (window.__HOSTED__) {
    copy.zh.privacy = "示例预览 · 真实年度小票请在本机生成";
    copy.en.privacy = "Sample preview · generate the real receipt on your machine";
    copy.zh.brand = "DEMO · " + REPORT.year;
    copy.en.brand = "DEMO · " + REPORT.year;
  }

  const t = () => copy[state.lang];
  const zh = () => state.lang === "zh";

  function fmtTokens(n) {
    if (zh()) return zhNumbers.format(Math.round(n)).replace(/([万亿])$/, " $1");
    if (n >= 1e9) return (n / 1e9).toFixed(2).replace(/\.?0+$/, "") + "B";
    if (n >= 1e6) return (n / 1e6).toFixed(1).replace(/\.0$/, "") + "M";
    if (n >= 1e3) return (n / 1e3).toFixed(1).replace(/\.0$/, "") + "K";
    return String(Math.round(n));
  }
  function pct(n) { return Math.round((n || 0) * 100); }
  function percentText(n) { return n>0 && !pct(n) ? "<1%" : pct(n)+"%"; }
  function percent(n) { return n > 0 && !pct(n) ? "&lt;1%" : pct(n) + "%"; }
  function money(n) { return (Math.round((n || 0) * 100) / 100).toLocaleString("en-US"); }

  function qrSvg(text) {
    const factory = window.qrcode;
    const qr = factory(0, "M");
    qr.addData(text);
    qr.make();
    const n = qr.getModuleCount();
    let path = "";
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        if (qr.isDark(r, c)) path += "M" + c + " " + r + "h1v1h-1z";
      }
    }
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="-1 -1 ' + (n + 2) + " " + (n + 2) + '" shape-rendering="crispEdges"><rect x="-1" y="-1" width="' + (n + 2) + '" height="' + (n + 2) + '" fill="#FAF7F0"/><path fill="#1A1917" d="' + path + '"/></svg>';
  }

  const barWidths = [2,1,1,3,1,2,1,1,2,3,1,1,1,2,2,1,3,1,2,1,1,1,2,1,3,2,1,1,2,1,1,3,1,2,2,1,1,1,3,1,2,1,2,1,1,2,3,1,1,2,1,1,2,1,3,1];
  function barcodeHtml() {
    return barWidths.map((w, i) => '<span style="display:block;width:' + w + "px;margin-right:" + (i % 3 === 0 ? 2 : 1) + "px;background:" + (i % 2 === 0 ? "#1A1917" : "transparent") + '"></span>').join("");
  }

  function paperSvg(id) {
    return '<svg class="paper" xmlns="http://www.w3.org/2000/svg"><filter id="pg' + id + '"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="3" seed="7" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 0.42  0 0 0 0 0.36  0 0 0 0 0.26  0 0 0 0.55 0"/></filter><rect width="100%" height="100%" filter="url(#pg' + id + ')"/></svg>';
  }

  function chrome() {
    const c = t();
    return '<div class="top"><div class="brand"><span class="dot"></span><span>' + c.brand + '</span></div><div class="ctrls">' +
      (REPORT.demo ? '<span class="badge">' + c.demo + "</span>" : "") +
      '<button class="lang" type="button" data-lang><b>中</b><i>EN</i></button></div></div>';
  }

  function receipt(inner) {
    return '<div class="receipt" data-receipt>' + paperSvg(state.paperId++) + '<div class="receipt-inner ink">' + inner + "</div></div>";
  }

  function hostedBar() {
    if (!window.__HOSTED__) return "";
    const c = t();
    return '<div class="hosted-bar"><div><div class="hosted-hint">' + c.hostedHint +
      '</div><code>npx @velist/coding-wrapped --lan</code></div><button type="button" data-copy>' +
      c.copyCmd + '</button><a class="star-link" href="' + QR_URL + '" target="_blank" rel="noopener">' +
      c.starBtn + "</a></div>";
  }

  function serialCode() {
    const date = night.at ? night.dateLabel.replace(".", "") + " · " + night.timeLabel.replace(":", "") : totals.sessions;
    return REPORT.year + " · " + date;
  }

  const say = (cn, en) => zh() ? cn : en;
  const slip = () => window.__RECEIPT__[state.lang];
  const fmt = n => n.toLocaleString("en-US");
  const shortDate = s => s ? s.slice(5).replace("-", ".") : "—";
  const coverage = () => [REPORT.coverageStart, REPORT.coverageEnd].map(shortDate).join(" → ");
  const lateLabel = () => night.at ? night.dateLabel + " · " + night.timeLabel : "—";
  const phraseCounts = () => fmt(REPORT.politeCount) + " / " + fmt(REPORT.pushbackCount);
  const paired = REPORT.pairedDialogue;
  const orderLabel = () => say("下单 / 出餐", "Orders / turns");
  const orders = () => fmt(totals.prompts) + " / " + fmt(totals.turns);
  const span = s => [s.turns ? fmt(s.turns) + say(" 轮", " turns") : "", s.minutes ?
    (s.minutes >= 60 ? Math.floor(s.minutes / 60) + "h" : "") + (s.minutes % 60 ? s.minutes % 60 + "m" : "") : ""].filter(Boolean).join(" · ");
  const fee = () => "$" + money(totals.estimatedCostUsd);
  const mast = (label, title) => `<div class="mast"><div class="kicker">${label}</div><h1>${title}</h1></div>`;
  const shop = (cn, en) => `<div class="shop-rule"><b>${say("※ 店规", "HOUSE RULE")}</b> ${say(cn, en)}</div>`;
  const stamp = text => text ? `<span class="mark">${text}</span>` : "";
  const marks = list => `<div class="marks">${list.filter(Boolean).map(stamp).join("")}</div>`;
  const note = text => text ? `<div class="fine-print">${text}</div>` : "";
  const labelRow = (label, value) => `<div class="till-row"><span>${label}</span><b>${value}</b></div>`;
  const amount = () => totals.tokens ? fmtTokens(totals.tokens) + " Token" : fmt(totals.sessions) + " " + t().sessions;
  const modelName = () => REPORT.topModels[0]?.name || "—";

  function item(no, k, v, small, bar, share, sub) {
    return `<div class="item"><div class="no">${no}</div><div><div class="k">${k}</div>
      ${sub ? `<div class="note">${sub}</div>` : ""}
      ${bar ? `<div class="bar"><i style="width:${pct(share)}%"></i></div>` : ""}
      </div><div class="v"><b>${v}</b>${small ? `<small class="${bar ? "em" : ""}">${small}</small>` : ""}</div></div>`;
  }

  function pageCover() {
    const c = t(), a = REPORT.agentsDetected, empty = !totals.sessions;
    const seats = a.length + say(" 家 Agent · ", " agents · ") + slip().model.seating;
    const stamps = a.map(x => `<span class="agent-stamp">${x.label}</span>`).join("");
    const head = labelRow(say("门店", "Store"), window.__HOSTED__ ? say("演示店", "Demo") : "localhost") +
      labelRow(say("收银", "Cashier"), REPORT.favoriteAgent?.name || "—") +
      labelRow(say("营业", "Open"), coverage()) + labelRow(say("座位", "Seats"), seats);
    return receipt(chrome() + hostedBar() + `<div class="cover-hero">
      <div class="mast"><div class="kicker">${c.kicker}</div><h1>${c.title}</h1>
      <div class="sub"><i></i><span class="lat">${c.sub}</span><i></i></div></div>
      <hr class="rule dbl">
      ${empty ? `<div class="empty">${c.empty}</div>` : `<div class="till">${head}</div>
      <div class="stamps" tabindex="0">${stamps}</div>`}
      <div class="privacy">● ${c.privacy}</div></div>
      <div class="meta-strip"><div class="meta-row"><span>${c.serial} ${serialCode()}</span>
      <span>${say("共 " + pages.length + " 联", pages.length + " slips")}</span></div>
      <button type="button" class="barcode" data-beep aria-label="${say("扫条码", "Beep the barcode")}">${barcodeHtml()}</button></div>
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
    const c = t(), s = slip(), fav = REPORT.favoriteAgent, units = totalUnits();
    const [n, unit] = units[state.unit];
    const rows = [
      [say("收银员", "Cashier"), fav ? fav.name : "—", fav ? percent(fav.share) + (totals.tokens ? " Token" : " " + c.sessions) : ""],
      REPORT.topModels.length && [say("招牌模型", "Top model"), modelName(), s.model.split],
      night.at && [c.late, lateLabel()],
      (totals.prompts || totals.turns) && [orderLabel(), orders()],
      totals.tokens && [c.sessionTotal, fmt(totals.sessions) + " " + c.sessions, s.per ? say("场均 ", "Avg ") + fmtTokens(Math.round(s.per)) + " Token" : ""],
      (totals.prompts || REPORT.politeCount || REPORT.pushbackCount) && [c.eggs, phraseCounts()],
    ].filter(Boolean).map(([k,v,sub],i)=>item("0"+(i+1),k,v,sub)).join("");
    return receipt(chrome() + `<div class="hero"><div class="lead">${c.lead} ${stamp(s.tier)}</div>
      <button class="num" type="button" data-units ${units.length < 2 ? "disabled" : ""}><b data-count class="${n.length>=7?"wide":""}">${n}</b><span>${unit}</span></button>
      ${units.length>1 ? `<div class="tap-hint">${say("点数字换个单位", "Tap the total to switch units")} ↻</div>` : ""}
      <div class="conv">${totals.booksSanti ? c.books(totals.booksSanti) + " · " : ""}${s.quip}</div></div>
      <div class="items">${rows}</div>
      ${s.books ? `<div class="aside">${s.books}</div>` : ""}
      ${totals.tokens ? `<div class="balance">${labelRow(say("应付", "Estimate"),c.bill(money(totals.estimatedCostUsd)))}
        ${labelRow(say("实付", "Paid"),say("以服务商账单为准", "See provider bill"))}</div>` : ""}
      ${totals.tokens ? shop("按内置价目表离线估算，小票不负责报销。", "Offline API estimate. Not valid for expenses.") :
        shop("只数收到的单，不猜没记的用量。", "Orders counted. No guessing about missing tokens.")}`);
  }

  function pageOrders() {
    const s = slip(), c = t(), ratio = s.ratio;
    const maxLines = Math.min(12, Math.ceil(ratio));
    const strips = Array.from({length:maxLines},(_,i)=>`<i style="--i:${i};--fill:${Math.min(1,ratio-i)}"></i>`).join("");
    const measured = paired && (paired.prompts !== totals.prompts || paired.turns !== totals.turns);
    const detail = ratio ? `<div class="kitchen-counts">
        ${labelRow(say("下单 · 你发的消息", "Orders · your prompts"),fmt(paired.prompts))}
        ${labelRow(say("出餐 · Agent 轮次", "Served · agent turns"),fmt(paired.turns))}</div>` : "";
    const longest = REPORT.longestSession;
    const focus = ratio ? "1 : " + (ratio < .05 ? "&lt;0.1" : ratio.toFixed(1)) :
      REPORT.avgTurnsPerSession ? REPORT.avgTurnsPerSession + c.rounds : span(longest);
    return receipt(chrome() + mast(say("KITCHEN · 出餐比", "KITCHEN · ORDER RATIO"),
      ratio ? say("你说一句，它跑几轮", "One order, how many turns?") : REPORT.avgTurnsPerSession ? c.avgTurns : c.marathon) +
      `<button type="button" class="order-ratio" data-run ${ratio?"":"disabled"}>
      <b>${focus}</b>${ratio ? `<span class="order-strips"><i></i><em>→</em>${strips}${ratio>12?"+":""}</span>
      <span class="tap-hint">${say("点一下，再出一单", "Tap to replay")} ↻</span>` : ""}</button>
      ${detail}
      <div class="quip">${ratio ? s.ratioNote : s.pace}</div>
      <div class="kitchen-details">
      ${REPORT.avgTurnsPerSession && ratio ? labelRow(c.avgTurns, REPORT.avgTurnsPerSession+c.rounds)+note(s.pace) : ""}
      ${longest && (longest.turns || longest.minutes) && (ratio || REPORT.avgTurnsPerSession) ? labelRow(c.marathon,span(longest))+note(s.duration) : ""}
      </div>
      ${measured && ratio ? note(say("出餐比只算同时记下消息和轮次的会话。", "Ratio uses sessions with both prompts and turns.")) : ""}
      ${shop("时长按首末两笔记录算，中途去泡茶也算在里面。", "First to last entry. Tea breaks included.")}`);
  }

  function pageBurn() {
    const c = t(), s=slip();
    const parts = ["input","output","cacheRead","cacheWrite"];
    const names = zh()?["备料","出锅","回锅","冻库"]:["Prep","Served","Reheated","Frozen"];
    const top = parts.reduce((best, key, i) => totals[key] > totals[parts[best]] ? i : best, 0);
    const share = i => percent(totals[parts[i]]/totals.tokens);
    const grid = parts.map((key,i)=>`<button class="metric cook" type="button" aria-pressed="false" data-swap>
      <span><strong>${c[key]}</strong><small>${names[i]}</small></span><b>${fmtTokens(totals[key])}</b>
      <i style="--fill:${totals[key]/totals.tokens}"></i></button>`).join("");
    const read = totals.cacheRead > totals.input+totals.output && !REPORT.tokenDataPartial;
    const big = [say("上下文喂得很足。","Plenty of prep."),say("后厨火力全开。","The kitchen is on fire."),
      read ? say("比新炒多了 ","Ahead of fresh by ") + fmtTokens(totals.cacheRead-totals.input-totals.output) + " Token" :
      say("本店招牌菜，回锅上下文。","House special, reheated context."),say("先备料，再开火。","Prep now, cook later.")][top];
    const hit = totals.cacheHitRate;
    const familiar = hit >= .85 ? say("熟到不用看菜单。","No menu needed.") : hit >= .6 ? say("一大半是熟面孔。","Mostly familiar faces.")
      : hit >= .3 ? say("有新炒，也有回锅。","Fresh and reheated.") : say("几乎顿顿现做。","Mostly cooked fresh.");
    return receipt(chrome()+mast(c.burnKicker,say(amount()+"<br>都进了哪口锅","Where the tokens went"))+`
      <div class="metric-grid">${grid}</div>
      <div class="tap-hint">${say("点格子换成后厨叫法","Tap a tile for the kitchen name")} ↻</div>
      <div class="callout"><b>${names[top]} ${share(top)}</b> · ${big}
      ${top!==1?`<br>${say("真正出锅的占 ","Served output ")}${+(totals.output/totals.tokens*100).toFixed(1)}%`:""}</div>
      ${totals.cacheRead || totals.cacheWrite ? labelRow(c.cacheHit(pct(hit)),familiar) : ""}
      ${marks([read?say("回锅 > 新炒","Reheated > fresh"):s.usage,s.paceTag])}
      ${REPORT.tokenDataPartial?note(c.partial):""}
      ${shop("回锅是缓存读取，新炒指输入加输出。","Reheated means cache reads. Fresh means input plus output.")}`);
  }

  function pagePrefs() {
    const c = t(), {model} = slip();
    const seats=zh()?["东·庄","南","西","北"]:["E","S","W","N"];
    const bars=REPORT.agentShares.map((a,i)=>{
      const titles = REPORT.topModels.filter(m=>m.agents.includes(a.name)).map(m=>m.name);
      const info = titles.length ? say("在这家点过 ","Ordered here · ")+titles.join(" · ") : c.noModel;
      return `<details class="share-row"><summary>
        <span class="lab"><b>${seats[i] || say("凳","+")}</b><span>${a.name}</span>
        <small>${a.sessions} ${c.sessions}${a.tokens ? " · "+fmtTokens(a.tokens) : ""}</small>
        <span class="mono">${a.tokens||!totals.tokens?percent(a.share):"—"}</span></span>
        <span class="trackbar"><i style="width:${a.share*100}%"></i></span></summary>
        <div class="ordered">${info}</div></details>`;
    }).join("");
    const models = REPORT.topModels.map((m,i)=>item(String(i+1).padStart(2,"0"),m.name,fmtTokens(m.tokens),percent(m.share),false,0,m.agents.join(" · "))).join("");
    const unknown = REPORT.unattributedTokens;
    const noteUnknown = unknown/totals.tokens >= .1 ? say("查无此模，好人好事不留名。","Anonymous good deeds.") : say("没写菜名，账照记。","No dish name. Still counted.");
    const missing = unknown ? item("—",c.unknown,fmtTokens(unknown),percent(unknown/totals.tokens),false,0,noteUnknown) : "";
    return receipt(chrome()+mast(c.prefKicker,model.headline)+note(model.table)+`
      <div class="rank-nav"><button type="button" data-rank="agents">Agent · ${REPORT.agentShares.length} ▾</button>
      <button type="button" data-rank="models">${c.topModels} · ${REPORT.topModels.length} ↓</button></div>
      <div class="rankings" tabindex="0"><div id="agents">${bars}</div>
      ${note(say("点 Agent 看它点过的模型","Tap an agent to see its models"))}
      ${totals.sessions>3 ? marks([REPORT.loyalty[state.lang],model.link]) : ""}
      <div id="models" class="hd"><span>${c.topModels}</span><span>TOKENS</span></div>
      ${model.line ? `<div class="model-line">${stamp(model.badge)} ${model.line}</div>` : ""}
      ${models || note(c.noModel)}${missing}${note(model.reuse)}
      </div>${shop("坐庄看份额。没写菜名的单列，不猜。","Biggest share deals. Unnamed models stay unnamed.")}`);
  }

  function hourText(h) {
    const n = REPORT.hourly[h];
    const line = !n ? say("零记录 · 打烊","Closed · no entries") :
      h===0 ? say("日期翻页，记录没停","Midnight special") : h<3 ? say("夜宵档","Late bites") :
      h===3 ? say("城市只剩便利店和这条记录","The corner store is still open") : h<6 ? say("天快亮了","Almost dawn") :
      h<9 ? say("早班地铁时段","Early shift") : h<12 ? say("上午档","Morning rush") : h<14 ? say("午饭档","Lunch") :
      h<18 ? say("下午茶档","Tea break") : h<20 ? say("晚饭档","Dinner") : h<22 ? say("黄金档","Prime time") : say("夜宵开张","Late bites");
    return String(h).padStart(2,"0")+":00 · "+(n?fmt(n)+say(" 笔"," entries")+" · ":"")+line;
  }

  function metric(name,value) {
    return `<div class="metric"><small>${name}</small><b>${value}</b></div>`;
  }
  function pageRhythm() {
    const c = t(), s = slip().time;
    const max = Math.max(...REPORT.hourly);
    const hours = REPORT.hourly.map((n,h)=>`<button type="button" data-hour="${h}"
      aria-label="${hourText(h)}" class="${h<=5||h>=22?"hot":""}" aria-pressed="${state.hour===h}">
      <i style="height:${n/max*100}%"></i></button>`).join("");
    const day=totals.tokens && REPORT.busiestDay, week=totals.tokens && REPORT.busiestWeek;
    const dayText=day?shortDate(day.date)+(day.sessions?" · "+day.sessions+say(" 场"," starts"):""):"";
    return receipt(chrome()+mast(c.rhythmKicker,s.peak)+`
      <div class="hours">${hours}</div>
      <div class="hours-axis mono"><span>00</span><span>06</span><span>12</span><span>18</span><span>24</span></div>
      <div class="hour-focus" aria-live="polite">${hourText(state.hour)}</div>${note(s.gap)}
      <div class="hero">${night.at?`<div class="num night-time"><b>${lateLabel()}</b></div><div class="lead">${c.late}</div>`:""}
      ${note("22:00–06:00 · "+s.share+" · "+s.nightLine)}</div>
      <div class="metric-grid">
      ${metric(c.streak,REPORT.longestStreakDays+" "+c.days)}
      ${day?metric(c.busyDay,dayText):""}
      ${week?metric(c.busyWeek,zh()?"第 "+Number(week.label.split("W")[1])+" 周":week.label):""}
      ${metric(c.coverage,coverage())}</div>
      <div class="aside">${stamp(s.special)} ${s.same?say("最忙也最晚，记了 ","Busiest and latest. ")+fmtTokens(day.tokens)+" Token":s.streak}</div>
      ${!REPORT.demo?note(zh()?REPORT.coverageNoteZh:REPORT.coverageNoteEn):""}
      ${shop("只记几点有记录，不管你睡没睡。","Clock times only. No sleep tracking.")}`);
  }

  function pageEggs() {
    const c=t(), s=slip(), p=REPORT.politeCount, f=REPORT.pushbackCount;
    const side=(kind,count,name)=>`<button type="button" data-word="${kind}" aria-pressed="false"><b>${fmt(count)}</b>
      <span>${name} ⓘ</span></button>`;
    const frequency = (name,n) => !n||!totals.prompts ? "" : labelRow(name,totals.prompts>=n ?
      say("约每 "+Math.round(totals.prompts/n)+" 条消息 1 次","~1 per "+Math.round(totals.prompts/n)+" prompts"):
      say("每条消息约 "+(n/totals.prompts).toFixed(1)+" 次","~"+(n/totals.prompts).toFixed(1)+" per prompt"));
    return receipt(chrome()+mast(c.collabKicker,s.words.title)+`
      <div class="tug"><div class="tug-counts">${side("polite",p,c.thanks)}${side("fix",f,c.push)}</div>
      <div class="rope" style="--balance:${p+f?p/(p+f)*100:50}%"><i></i></div>
      <div class="word-tip" aria-live="polite">${say("点两边数字，看看都数了哪些词","Tap a count for the word list")}</div></div>
      <div class="quip">${s.words.verdict}</div>
      <div class="frequencies">${frequency(c.thanks,p)}${frequency(c.push,f)}</div>
      ${marks([s.voice])}
      ${shop("只数词，不听语气。小票不印原话。","Words counted, tone unknown. No original prompts printed.")}`);
  }

  function pagePersona() {
    const c=t(), s=slip(), p=REPORT.persona;
    const extras=(p.also||[]).map((a,i)=>`<button type="button" data-also="${i}" aria-expanded="false">${a[state.lang]} ＋</button>`).join("");
    const line=zh()?p.zhLine.replace("。","。<br>"):p.enLine;
    return receipt(chrome()+`<div class="kicker title-kicker">${c.personaKicker}</div>
      <div class="persona-block"><h2>${p[state.lang]}</h2>
      <button class="stamp thud" type="button" aria-label="${say("再盖一次","Stamp again")}" data-stamp>
        <span><b>${c.verified}</b><b>${c.verified2}</b></span></button></div>
      <p class="persona-line">${line}</p>
      <div class="written"><span>${say("本单备注","ORDER NOTE")}</span>${s.quote}</div>
      ${marks(s.tags)}
      ${extras ? `<div class="also">${c.also} ${extras}</div>` : ""}
      <div class="till proof">
      ${labelRow(c.favAgent,REPORT.favoriteAgent?.name||"—") + labelRow(c.lead,amount()) +
        (night.at && p.id!=="night-foreman"?labelRow(c.late,lateLabel()):labelRow(c.sessionTotal,fmt(totals.sessions)))}</div>
      ${s.manager?`<div class="aside">${s.manager}</div>`:""}
      ${projectFooter()}
      ${shop("称号只看账本，不看人。","The title describes the receipt, not the person.")}`);
  }

  function projectFooter() {
    const c = t();
    return `<div class="foot"><div class="qr">${qrSvg(QR_URL)}</div>
      <div><div class="scan">${c.scan}</div><div class="priv"><b>●</b> ${c.posterNote}</div></div></div>`;
  }

  function pagePoster() {
    const c=t();
    return receipt(chrome()+hostedBar()+mast(c.posterKicker,c.posterTitle)+`
      <div class="stub" data-tear><div class="tear-rule">↓ ${say("沿虚线往下撕","Pull down to tear off")} ↓</div>
      <img class="poster-preview" id="posterPreview" alt="${say("小票存根预览","Receipt stub preview")}" draggable="false"></div>
      <div class="actions"><button class="primary" type="button" id="downloadPoster">${c.download}</button>
      <a class="star-link" href="${QR_URL}" target="_blank" rel="noopener">${c.starBtn}</a></div>
      <div class="actions"><button type="button" id="redrawPoster">${c.regen}</button></div>
      ${shop("Token 当面点清，关页概不负责。谢谢惠顾，明年再来对账。","Count your tokens before you leave. See you next year.")}`);
  }

  const pages = totals.sessions ? [
    pageCover, pageSummary,
    (slip().ratio || REPORT.avgTurnsPerSession || REPORT.longestSession?.minutes || REPORT.longestSession?.turns) && pageOrders,
    totals.tokens && pageBurn, REPORT.agentShares.length && pagePrefs,
    REPORT.hourly.some(Boolean) && pageRhythm, (REPORT.politeCount || REPORT.pushbackCount) && pageEggs,
    pagePersona, pagePoster,
  ].filter(Boolean) : [pageCover];
  state.unit = 0;
  state.hour = slip().time.h;
  state.hits = 0;

  function clipReceipt(el) {
    const W = el.offsetWidth, H = el.offsetHeight;
    if (!W || !H) return;
    const teeth = 24, tw = W / teeth, d = 6, ny = Math.round(H * 0.66), nr = 9;
    let path = "M 0 " + d;
    for (let i = 0; i < teeth; i++) path += " L " + (i * tw + tw / 2).toFixed(2) + " 0 L " + ((i + 1) * tw).toFixed(2) + " " + d;
    path += " L " + W + " " + (ny - nr) + " A " + nr + " " + nr + " 0 0 0 " + W + " " + (ny + nr);
    path += " L " + W + " " + (H - d);
    for (let i = teeth; i > 0; i--) path += " L " + ((i - 1) * tw + tw / 2).toFixed(2) + " " + H + " L " + ((i - 1) * tw).toFixed(2) + " " + (H - d);
    path += " L 0 " + (ny + nr) + " A " + nr + " " + nr + " 0 0 0 0 " + (ny - nr) + " Z";
    el.style.clipPath = 'path("' + path + '")';
  }

  function render() {
    document.body.classList.toggle("en", !zh());
    document.body.classList.toggle("hosted", !!window.__HOSTED__);
    document.documentElement.lang = zh() ? "zh-CN" : "en";
    const track = document.getElementById("track");
    state.paperId = 0;
    track.innerHTML = pages.map(fn => `<section class="page ${fn.name.slice(4).toLowerCase()}">${fn()}</section>`).join("");
    document.querySelector(".nav").hidden = pages.length === 1;
    document.getElementById("dots").innerHTML = pages.map((_,i) =>
      `<button type="button" data-jump="${i}" aria-label="${say("第 ", "Page ")}${i+1}${say(" 页", "")}"></button>`).join("");
    track.querySelectorAll("[data-receipt]").forEach(clipReceipt);
    bind();
    go(state.page);
  }

  function go(n) {
    state.page = Math.max(0, Math.min(pages.length - 1, n));
    const track = document.getElementById("track");
    track.style.transform = "translateY(" + (-state.page * 100) + "%)";
    [...track.children].forEach((el,i) => {
      el.inert = i !== state.page;
      el.classList.toggle("active", i === state.page);
    });
    document.querySelectorAll("[data-jump]").forEach((dot,i)=> {
      dot.classList.toggle("on",i===state.page);
      dot.setAttribute("aria-current",i===state.page ? "page" : "false");
    });
    const show = pages[state.page];
    if (show === pagePoster) drawPoster();
    if (show === pageSummary && !state.unit && !state.counted) {
      state.counted = true;
      animateCounts();
    }
    if (show === pageOrders) runKitchen();
  }

  function toast(message) {
    let box = document.querySelector(".toast");
    if (!box) {
      box = document.createElement("div");
      box.className = "toast";
      box.setAttribute("role","status");
      document.body.append(box);
    }
    box.textContent = message;
    clearTimeout(state.toastTimer);
    state.toastTimer = setTimeout(()=>box.remove(),2400);
  }

  function beep() {
    toast(say("嘀。NO. " + serialCode() + "，一年只此一张。","Beep. NO. " + serialCode() + ". One of a kind."));
    try {
      navigator.vibrate?.(25);
      const audio = new AudioContext();
      const tone = audio.createOscillator(), gain = audio.createGain();
      tone.frequency.value = 1040;
      gain.gain.value = .045;
      tone.connect(gain).connect(audio.destination);
      tone.start();
      tone.stop(audio.currentTime+.08);
      tone.onended = () => audio.close();
    } catch { /* Silent feedback still works. */ }
  }

  function runKitchen() {
    document.querySelectorAll(".order-strips i").forEach((strip,i)=>{
      if (strip.animate && !matchMedia("(prefers-reduced-motion: reduce)").matches)
        strip.animate([{opacity:0,transform:"translateY(-12px)"},{opacity:1,transform:"none"}],
          {duration:240,delay:i*110,fill:"backwards"});
    });
  }

  function openNote(idx) {
    const p = REPORT.persona.also[idx];
    const box = document.createElement("dialog");
    box.className = "phone-card award";
    box.innerHTML = `<form method="dialog"><h2>${p[state.lang]}</h2><button aria-label="${t().close}">×</button></form><p></p>`;
    box.querySelector("p").textContent = zh()?p.zhLine:p.enLine;
    document.body.append(box);
    box.addEventListener("close",()=>box.remove());
    box.showModal();
  }

  function tear(stub) {
    let start = null;
    stub.addEventListener("pointerdown",e=>{
      if (!e.isPrimary || e.button!==0) return;
      start = e.clientY;
      stub.setPointerCapture(e.pointerId);
    });
    stub.addEventListener("pointermove",e=>{
      if (start===null) return;
      const drag = Math.max(0, Math.min(84, e.clientY-start));
      stub.style.transform = "translateY("+drag+"px) rotate("+drag/42+"deg)";
      stub.classList.toggle("ready",drag>=54);
    });
    function end(e) {
      if (start === null) return;
      const done = e.type==="pointerup" && e.clientY-start>=54;
      start = null;
      stub.style.transform = "";
      stub.classList.remove("ready");
      if (done) {
        stub.animate?.([{transform:"translateY(62px) rotate(2deg)"},{transform:"translateY(0)"}],{duration:320});
        toast(say("存根撕好啦，拿稳。","Your stub is ready."));
        downloadPoster();
      }
    }
    stub.addEventListener("pointerup",end);
    stub.addEventListener("pointercancel",end);
  }

  function bind() {
    function click(selector, fn) {
      document.querySelectorAll(selector).forEach(el=>el.addEventListener("click",()=>fn(el)));
    }
    click("[data-phone]",openPhone);
    click("[data-jump]",el=>go(Number(el.dataset.jump)));
    click("[data-start]",()=>go(1));
    click("[data-lang]",toggleLang);
    click("[data-beep]",beep);
    click("[data-units]",el=>{
      const units = totalUnits();
      state.unit = (state.unit + 1) % units.length;
      const [n,unit] = units[state.unit];
      el.querySelector("b").outerHTML = `<b data-count class="${n.length>=7?"wide":""}">${n}</b>`;
      el.querySelector("span").textContent = unit;
    });
    click("[data-run]",runKitchen);
    click("[data-swap]",el=>el.setAttribute("aria-pressed",el.getAttribute("aria-pressed")!=="true"));
    click("[data-hour]",el=>{
      state.hour = Number(el.dataset.hour);
      document.querySelectorAll("[data-hour]").forEach(b=>b.setAttribute("aria-pressed",b===el));
      document.querySelector(".hour-focus").textContent=hourText(state.hour);
    });
    click("[data-word]",el=>{
      document.querySelectorAll("[data-word]").forEach(b=>b.setAttribute("aria-pressed",b===el));
      document.querySelector(".word-tip").textContent=el.dataset.word==="polite" ?
        say("记「谢谢」「辛苦了」「麻烦你」这类词","Counts “thanks”, “please”, “thank you”…") :
        say("记「不对」「报错」「重来」这类词","Counts “fix”, “error”, “try again”…");
    });
    click("[data-stamp]",el=>{
      const angle = -20 + Math.random()*16;
      el.style.transform = "rotate("+angle+"deg)";
      el.animate?.([{transform:"scale(1.4) rotate(-2deg)",opacity:.1},{transform:el.style.transform,opacity:1}],
        {duration:320,easing:"cubic-bezier(.2,1.4,.3,1)"});
      if (++state.hits%3===0) toast(say("别盖了，纸要破了。","Easy. You’ll stamp right through it."));
    });
    click("[data-also]",el=>openNote(el.dataset.also));
    click("[data-rank]",el=>{
      const target=document.getElementById(el.dataset.rank);
      target.parentElement.scrollTop=target.offsetTop;
    });
    click("[data-copy]",async btn=>{
      const command = btn.closest(".hosted-bar").querySelector("code");
      try {
        await navigator.clipboard.writeText(command.textContent);
        btn.textContent = t().copied;
      } catch {
        window.getSelection().selectAllChildren(command);
      }
    });
    click("#downloadPoster",downloadPoster);
    click("#redrawPoster",()=>{drawPoster(); toast(say("已重印当前语言的存根。","Reprinted in this language."));});
    document.querySelectorAll("[data-tear]").forEach(tear);
  }

  function openPhone() {
    const c = t();
    const dialog = document.createElement("dialog");
    dialog.className = "phone-card";
    dialog.setAttribute("aria-label", c.phone);
    dialog.innerHTML = '<form method="dialog"><h2>' + c.phone + '</h2><button aria-label="' + c.close +
      '">×</button></form><p>' + c.phoneTip + '</p><div class="phone-qr" hidden></div><strong role="status"></strong>' +
      '<label hidden>' + c.changeIp + '<select></select></label><a class="mono" hidden></a><p>' + c.phoneHelp +
      '</p><p class="phone-keep">' + c.phoneKeep + "</p>";
    const select = dialog.querySelector("select");
    const link = dialog.querySelector("a");
    const qr = dialog.querySelector(".phone-qr");
    const status = dialog.querySelector("strong");
    const endpoint = new URL("/lan-status", location.href);
    endpoint.search = location.search;
    const messages = { sent: c.phoneSent, opened: c.phoneOpened, denied: c.phoneDenied };
    let chosenIp;
    let lastRequest;
    let timer;

    function update() {
      const ip = select.value;
      qr.hidden = link.hidden = !ip;
      if (!ip) {
        link.removeAttribute("href");
        qr.replaceChildren();
        status.textContent = c.phoneOffline;
        return;
      }
      const url = new URL(location.href);
      url.hostname = ip;
      if (link.href !== url.href) {
        link.href = link.textContent = url.href;
        qr.innerHTML = qrSvg(url.href);
      }
      const message = lastRequest && lastRequest.address === ip ? messages[lastRequest.result] : c.phoneWaiting;
      if (status.textContent !== message) status.textContent = message;
    }

    async function refresh() {
      try {
        const response = await fetch(endpoint, { cache: "no-store" });
        if (!response.ok) throw new Error("LAN service unavailable");
        const data = await response.json();
        const ips = data.addresses;
        if (ips.length !== select.length || ips.some((ip, i) => select.options[i].value !== ip)) {
          select.replaceChildren(...ips.map((ip) => new Option(ip, ip)));
          select.value = ips.includes(chosenIp) ? chosenIp : ips[0] || "";
        }
        select.parentElement.hidden = ips.length < 2;
        lastRequest = data.lastRequest;
        update();
      } catch {
        qr.hidden = link.hidden = select.parentElement.hidden = true;
        status.textContent = c.phoneStopped;
      }
      if (dialog.open) timer = setTimeout(refresh, 1500);
    }
    select.addEventListener("change", () => {
      chosenIp = select.value;
      update();
    });
    dialog.addEventListener("close", () => {
      clearTimeout(timer);
      dialog.remove();
    });
    document.body.append(dialog);
    dialog.showModal();
    refresh();
  }

  function toggleLang() {
    state.lang = state.lang === "zh" ? "en" : "zh";
    try { localStorage.setItem("coding-wrapped-lang", state.lang); } catch { /* Session only. */ }
    render();
  }

  function animateCounts() {
    document.querySelectorAll("[data-count]").forEach((el) => {
      // Keep the final unit and precision throughout the count, e.g. 0.01 亿 → 1.49 亿.
      const parts = el.textContent.match(/^(\d+(?:\.(\d+))?)(.*)$/);
      if (!parts) return;
      const target = Number(parts[1]);
      const precision = (parts[2] || "").length;
      const start = performance.now();
      const tick = (now) => {
        const p = Math.min(1, (now - start) / 900);
        if (!el.isConnected) return;
        el.textContent = (target * (1 - Math.pow(1 - p, 3))).toFixed(precision) + parts[3];
        if (p < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
  }

  function drawQr(ctx, x, y, size) {
    const factory = window.qrcode;
    const qr = factory(0, "M");
    qr.addData(QR_URL);
    qr.make();
    const n = qr.getModuleCount();
    const cell = size / (n + 2);
    ctx.fillStyle = "#FAF7F0";
    ctx.fillRect(x, y, size, size);
    ctx.fillStyle = "#1A1917";
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        if (qr.isDark(r, c)) ctx.fillRect(x + (c + 1) * cell, y + (r + 1) * cell, cell, cell);
      }
    }
  }

  function drawPoster() {
    const canvas = document.createElement("canvas");
    canvas.width = 1080;
    canvas.height = 1920;
    const ctx = canvas.getContext("2d");
    const c = t();
    ctx.fillStyle = "#E9E1D1";
    ctx.fillRect(0, 0, 1080, 1920);
    ctx.fillStyle = "#FAF7F0";
    roundReceipt(ctx, 48, 48, 984, 1824);
    const mono = "'JetBrains Mono', Menlo, monospace";
    const serif = "'Noto Serif CJK SC', 'Songti SC', 'STSong', Palatino, serif";
    const ink = "#1A1917", muted = "#66625A", red = "#D94326", green = "#1D6B4E";
    function print(text, x, y, font, color = ink, align = "left", width = 888) {
      ctx.fillStyle = color;
      ctx.font = font;
      ctx.textAlign = align;
      ctx.fillText(text, x, y, width);
    }
    function rule(y, width = 2, color = ink, dash = []) {
      ctx.setLineDash(dash);
      ctx.lineWidth = width;
      ctx.strokeStyle = color;
      ctx.beginPath();
      ctx.moveTo(96, y);
      ctx.lineTo(984, y);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    const s = slip(), time = s.time, fav = REPORT.favoriteAgent;
    const header = REPORT.year + say("  CODING 年度小票", "  CODING RECEIPT");
    print("●",96,122,"28px sans-serif",red,"left");
    print(header,138,123,"bold 36px "+mono,ink,"left",602);
    if (REPORT.demo) {
      ctx.strokeStyle=muted;
      ctx.lineWidth=2;
      ctx.strokeRect(788,82,196,54);
      print(c.demo,886,119,"24px "+mono,muted,"center",174);
    }
    print("localhost  ·  NO. "+serialCode(),96,180,"25px "+mono,muted,"left",524);
    if (REPORT.coverageStart) print(coverage(),984,180,"27px "+mono,muted,"right",350);
    rule(212,2,muted,[11,10]);
    print("「"+s.quote+"」",96,290,"bold 46px "+serif,green,"left",880);
    print(REPORT.persona[state.lang],90,450,"900 107px "+serif,ink,"left",665);
    ctx.save();
    ctx.translate(874,413);
    ctx.rotate(-.19);
    ctx.strokeStyle=red;
    ctx.lineWidth=6;
    for (const radius of [98,85]) {
      ctx.beginPath();ctx.arc(0,0,radius,0,Math.PI*2);ctx.stroke();
    }
    print(c.verified,0,-9,"bold 31px "+serif,red,"center",130);
    print(c.verified2,0,44,"900 43px "+serif,red,"center",130);
    ctx.restore();
    const badges = s.tags.length ? s.tags : [s.model.seating];
    let left = 96;
    for (const text of badges) {
      ctx.font="bold 31px "+serif;
      const w=Math.min(270,ctx.measureText(text).width+50);
      ctx.lineWidth=2.5;ctx.strokeStyle=red;ctx.strokeRect(left,536,w,62);
      print(text,left+w/2,579,ctx.font,red,"center",w-28);
      left+=w+24;
    }
    rule(635,4);rule(645);
    const figures = [
      [totals.tokens ? fmtTokens(totals.tokens) : fmt(totals.sessions), totals.tokens ? (REPORT.tokenDataPartial ? say("已知 Token","REPORTED TOKENS") : say("全年 Token","TOTAL TOKENS")) : c.sessionTotal],
      night.at ? [night.timeLabel,c.late+" · "+night.dateLabel] :
        totals.tokens ? [fmt(totals.sessions),c.sessionTotal] : [String(REPORT.agentShares.length),"AGENTS"],
    ];
    figures.forEach(([value,label],i)=>{
      const x=i?775:305;
      print(value,x,766,"600 98px "+mono,ink,"center",411);
      print(label,x,820,"31px "+mono,muted,"center",416);
    });
    ctx.fillStyle="#bfb9af";
    ctx.fillRect(539,682,2,147);
    const rows = [
      fav && [say("收银 · 主场","Top agent"),fav.name+" · "+percentText(fav.share)],
      REPORT.topModels.length && [say("招牌模型","Top model"),modelName()+" · "+s.model.split],
      paired?.turns && paired.prompts && [orderLabel(),fmt(paired.prompts)+" / "+fmt(paired.turns)+"   (1 : "+s.ratio.toFixed(1)+")"],
      time.peak && [say("最旺时段","Peak hour"),time.peak],
      REPORT.longestSession && span(REPORT.longestSession) && [c.marathon,span(REPORT.longestSession)],
      (REPORT.politeCount || REPORT.pushbackCount) && [c.eggs,phraseCounts()],
      totals.tokens && [say("会话 · 场均","Sessions · avg"),fmt(totals.sessions)+(s.per?" · "+fmtTokens(Math.round(s.per))+" Token":"")],
      REPORT.persona.also?.length && [c.also,REPORT.persona.also.map(p=>p[state.lang]).join(" · ")]
    ].filter(Boolean);
    const pitch=Math.min(90,528/rows.length);
    const y0=864+(528-pitch*rows.length)/2;
    rows.forEach(([k,v],i)=>{
      const y=y0+i*pitch;
      rule(y,1.5,"#d8d0c5");
      print(String(i+1).padStart(2,"0"),96,y+pitch*.68,"25px "+mono,red,"left");
      print(k,154,y+pitch*.68,"31px sans-serif",ink,"left",224);
      print(v,984,y+pitch*.68,"bold 32px "+mono,ink,"right",590);
    });
    rule(1392);
    const sub = s.manager || s.model.line || s.quip || say("一笔一笔都在。","Every order counts.");
    print(sub,540,1451,"bold 34px "+serif,green,"center",880);
    const bill=totals.tokens ? (totals.booksSanti?c.books(totals.booksSanti)+" · ":"")+
      c.bill(money(totals.estimatedCostUsd))+say(" · 实付看账单"," · See provider bill") : c.noTokens;
    print(bill,540,1505,"26px sans-serif",muted,"center",880);
    rule(1554,3,muted,[12,10]);
    ctx.fillStyle="#E9E1D1";
    for(const x of [48,1032]){ctx.beginPath();ctx.arc(x,1554,24,0,Math.PI*2);ctx.fill();}
    drawQr(ctx,96,1599,196);
    print(c.scan,330,1646,"bold 35px sans-serif",ink,"left",650);
    print(c.posterNote,330,1698,"27px sans-serif",green,"left",650);
    ctx.fillStyle=ink;
    let x=330;
    barWidths.forEach((width,i)=>{
      if(i%2===0) ctx.fillRect(x,1734,width*3.45,47);
      x+=width*3.45+2;
    });
    print(say("存根联","STUB"),980,1770,"bold 27px "+mono,muted,"right",130);
    print(c.closing,540,1830,"26px "+serif,ink,"center",880);
    state.posterUrl = canvas.toDataURL("image/png");
    document.getElementById("posterPreview").src = state.posterUrl;
    window.__POSTER_DATA_URL__ = state.posterUrl;
  }

  function roundReceipt(ctx, x, y, w, h) {
    const teeth = 28, tw = w / teeth, d = 16;
    ctx.beginPath();
    ctx.moveTo(x, y + d);
    for (let i = 0; i < teeth; i++) {
      ctx.lineTo(x + i * tw + tw / 2, y);
      ctx.lineTo(x + (i + 1) * tw, y + d);
    }
    ctx.lineTo(x + w, y + h - d);
    for (let i = teeth; i > 0; i--) {
      ctx.lineTo(x + (i - 1) * tw + tw / 2, y + h);
      ctx.lineTo(x + (i - 1) * tw, y + h - d);
    }
    ctx.closePath();
    ctx.fillStyle = "#FAF7F0";
    ctx.fill();
  }

  function downloadPoster() {
    if (!state.posterUrl) drawPoster();
    const a = document.createElement("a");
    a.href = state.posterUrl;
    a.download = "coding-wrapped-" + REPORT.year + "-" + state.lang + ".png";
    a.click();
  }

  // navigation
  document.getElementById("prev").addEventListener("click", () => go(state.page - 1));
  document.getElementById("next").addEventListener("click", () => go(state.page + 1));
  window.addEventListener("keydown", (e) => {
    if (document.querySelector("dialog[open]") || e.target.closest?.(".rankings")) return;
    if (e.key === "ArrowDown" || e.key === "ArrowRight" || e.key === "PageDown") go(state.page + 1);
    if (e.key === "ArrowUp" || e.key === "ArrowLeft" || e.key === "PageUp") go(state.page - 1);
  });
  let startY = null;
  const viewport = document.getElementById("viewport");
  function canScroll(target) {
    if (target.closest("[data-tear]")) return true;
    const list = target.closest(".rankings,.stamps,.receipt-inner");
    return list && list.scrollHeight > list.clientHeight;
  }
  viewport.addEventListener("touchstart", (e) => {
    startY = canScroll(e.target) ? null : e.touches[0].clientY;
  }, { passive: true });
  viewport.addEventListener("touchend", (e) => {
    if (startY == null) return;
    const dy = e.changedTouches[0].clientY - startY;
    startY = null;
    if (dy < -40) go(state.page + 1);
    if (dy > 40) go(state.page - 1);
  });
  let dragY = null;
  viewport.addEventListener("pointerdown", (e) => {
    dragY = e.pointerType === "touch" || canScroll(e.target) ? null : e.clientY;
  });
  viewport.addEventListener("pointerup", (e) => {
    if (dragY == null) return;
    const dy = e.clientY - dragY;
    dragY = null;
    if (dy < -50) go(state.page + 1);
    if (dy > 50) go(state.page - 1);
  });

  window.addEventListener("resize", () => document.querySelectorAll("[data-receipt]").forEach(clipReceipt));
  render();
  // Only the live LAN view acknowledges its first paint, with an empty request to the same computer.
  if (document.body.hasAttribute("data-phone-view") && location.protocol === "http:" && location.search) {
    requestAnimationFrame(() => requestAnimationFrame(() => {
      fetch("/lan-ready" + location.search, { method: "POST", cache: "no-store" }).catch(() => {});
    }));
  }
})();
