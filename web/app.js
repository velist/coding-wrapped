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
      sub: "你和 AI 搭子的一年，打出来对个账",
      start: "开始打印",
      privacy: "本机生成 · 原始日志留在电脑上",
      phone: "用手机看我的小票",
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
      items: "明细 ITEM",
      qty: "数量 QTY",
      favAgent: "主力搭子",
      favModel: "用得最多的模型",
      favModelNote: "按已知模型用量排名",
      late: "夜里最晚一笔",
      noNight: "没记到夜间活动",
      eggs: "客气词 / 较真词",
      eggsNote: "按词计数",
      thanks: "客气词",
      push: "较真词",
      share: "占比",
      burnKicker: "TOKEN BURN · 消耗明细",
      burnTitle: "Token 都去哪了",
      input: "输入",
      output: "输出",
      cacheRead: "缓存读取",
      cacheWrite: "缓存写入",
      cacheHit: (p) => "缓存命中率 " + p + "%",
      billNote: "按内置价目表离线估算，实际扣款以服务商账单为准。",
      prefKicker: "PREFERENCES · 口味鉴定",
      prefTitle: "今年跟谁搭得最多",
      topModels: "模型用量",
      unknown: "未标明模型",
      noModel: "没找到带模型名的用量",
      sessions: "场会话",
      sessionTotal: "会话总数",
      rhythmKicker: "RHYTHM · 作息鉴定",
      rhythmTitle: "几点还在营业",
      streak: "最长连更",
      days: "天",
      busyDay: "最忙的一天",
      busyWeek: "最忙的一周",
      collabKicker: "PAIRING · 协作彩蛋",
      collabTitle: "客气，还是较真？",
      avgTurns: "平均每场",
      rounds: " 轮",
      marathon: "最长一场",
      durationNote: "时长取首末两条记录的跨度，中间可能去泡了杯茶。",
      phraseNote: "客气词包括「谢谢」「辛苦了」等，较真词包括「报错」「重来」等。小票只记次数。",
      personaKicker: REPORT.year + " 年度称号",
      also: "还解锁了",
      verified: String(REPORT.year).replace(/\d/g, (d) => "〇一二三四五六七八九"[d]),
      verified2: totals.sessions ? "已对账" : "待对账",
      posterKicker: "SHARE · 分享海报",
      posterTitle: "发群里<br>对个账",
      download: "保存海报 PNG",
      regen: "按当前语言重画",
      scan: "扫码，打印你自己的小票",
      coverage: "记录覆盖",
      partial: "有些记录没写用量或读不出来，这里只算读得到的部分。",
      noTokens: "日志里没记下 Token 用量",
      posterNote: "GitHub 开源项目 · 本地离线运行",
      closing: "谢谢惠顾，明年再对账",
      starBtn: "去 GitHub 点个 Star",
      copyCmd: "复制命令",
      copied: "已复制",
      hostedHint: "在电脑终端运行，打印自己的小票",
      agentsN: (n) => "记到 " + n + " 家 Agent",
      serial: "NO.",
    },
    en: {
      brand: "LOCAL · " + REPORT.year,
      demo: "DEMO DATA",
      kicker: "ANNUAL RECEIPT · YEAR IN REVIEW",
      title: REPORT.year + " Coding Agent<br>Wrapped",
      sub: "Your year, printed on paper.",
      start: "Print my receipt",
      privacy: "Generated locally · raw logs stay on your computer",
      phone: "View on phone",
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
      items: "ITEM",
      qty: "QTY / DETAIL",
      favAgent: "Top agent",
      favModel: "Top model",
      favModelNote: "By attributed tokens",
      late: "Latest at night",
      noNight: "No nighttime activity recorded",
      eggs: "Polite / fix phrases",
      eggsNote: "Phrase counts",
      thanks: "Polite phrases",
      push: "Fix / error phrases",
      share: "Share",
      burnKicker: "TOKEN BURN · THE TAB",
      burnTitle: "Where the tokens went",
      input: "Input",
      output: "Output",
      cacheRead: "Cache read",
      cacheWrite: "Cache write",
      cacheHit: (p) => "Cache hit rate " + p + "%",
      billNote: "An offline estimate using built-in API prices. See your provider for actual charges.",
      prefKicker: "PREFERENCES · HOUSE STYLE",
      prefTitle: "Who made the list?",
      topModels: "Models",
      unknown: "Model not recorded",
      noModel: "No attributed token counts",
      sessions: "sessions",
      sessionTotal: "Sessions",
      rhythmKicker: "RHYTHM · AFTER HOURS",
      rhythmTitle: "Opening hours",
      streak: "Longest streak",
      days: "days",
      busyDay: "Busiest day",
      busyWeek: "Busiest week",
      collabKicker: "PAIRING · FIELD NOTES",
      collabTitle: "Thanks or fixes?",
      avgTurns: "Avg turns / session",
      rounds: "",
      marathon: "Longest session",
      durationNote: "Duration spans the first and last entries, coffee breaks included.",
      phraseNote: "Polite phrases include “thanks” and “please”. Fixes include “error” and “bug”. Only counts appear here.",
      personaKicker: "YOUR " + REPORT.year + " TITLE",
      also: "Also earned",
      verified: String(REPORT.year),
      verified2: totals.sessions ? "TALLIED" : "BLANK",
      posterKicker: "SHARE · 9:16 POSTER",
      posterTitle: "Compare receipts",
      download: "Save PNG poster",
      regen: "Redraw in this language",
      scan: "Scan for the project on GitHub",
      coverage: "Coverage",
      partial: "Some records were unreadable or missing usage. Totals include only reported tokens.",
      noTokens: "No token counts recorded",
      posterNote: "Open source · Runs locally · Summary only",
      closing: "Thanks for stopping by. See you next year.",
      starBtn: "Star on GitHub",
      copyCmd: "Copy command",
      copied: "Copied",
      hostedHint: "Run in your terminal to print your receipt",
      agentsN: (n) => n + " agents recorded",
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

  function paperSvg() {
    return '<svg class="paper" xmlns="http://www.w3.org/2000/svg"><filter id="pg' + state.page + '"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="3" seed="7" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 0.42  0 0 0 0 0.36  0 0 0 0 0.26  0 0 0 0.55 0"/></filter><rect width="100%" height="100%" filter="url(#pg' + state.page + ')"/></svg>';
  }

  function chrome() {
    const c = t();
    return '<div class="top"><div class="brand"><span class="dot"></span><span>' + c.brand + '</span></div><div class="ctrls">' +
      (REPORT.demo ? '<span class="badge">' + c.demo + "</span>" : "") +
      '<button class="lang" type="button" data-lang><b>中</b><i>EN</i></button></div></div>';
  }

  function receipt(inner) {
    return '<div class="receipt" data-receipt>' + paperSvg() + '<div class="receipt-inner ink">' + inner + "</div></div>";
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

  function pageCover() {
    const c = t();
    const stamps = (REPORT.agentsDetected || []).map((a) => '<span class="agent-stamp">' + a.label + "</span>").join("");
    const empty = !totals.sessions;
    const count = (REPORT.agentsDetected || []).length;
    return receipt(
      chrome() +
      hostedBar() +
      '<div class="cover-hero">' +
      '<div class="mast"><div class="kicker">' + c.kicker + "</div><h1>" + c.title + '</h1><div class="sub"><i></i><span class="lat">' + c.sub + "</span><i></i></div></div>" +
      '<hr class="rule dbl">' +
      (empty ? '<div class="empty">' + c.empty + "</div>" : '<div class="stamps">' + stamps + "</div>") +
      '<div class="privacy">● ' + c.privacy + "</div>" +
      "</div>" +
      '<div class="meta-strip"><div class="meta-row"><span>' + c.serial + " " + serialCode() + "</span><span>" + c.agentsN(count) + '</span></div><div class="barcode">' + barcodeHtml() + "</div></div>" +
      '<div class="cover-actions"><button class="cta" type="button" data-start>' + c.start + "</button>" +
      (phoneEnabled ? '<button class="cta phone" type="button" data-phone>' + c.phone + "</button>" : "") +
      "</div>"
    );
  }

  function conversion() {
    const c = t();
    if (!totals.tokens) return c.noTokens;
    const books = totals.booksSanti ? c.books(totals.booksSanti) + " · " : "";
    return books + c.bill(money(totals.estimatedCostUsd));
  }

  function lateLabel() {
    return night.at ? night.dateLabel + " · " + night.timeLabel : "—";
  }

  function phraseCounts() {
    return REPORT.politeCount + " / " + REPORT.pushbackCount;
  }

  function pageSummary() {
    const c = t();
    const fav = REPORT.favoriteAgent;
    const useSessions = !totals.tokens;
    const count = useSessions ? totals.sessions : totals.tokens;
    const unit = useSessions ? c.sessions : "TOKENS";
    const number = fmtTokens(count);
    return receipt(
      chrome() +
      '<div class="hero"><div class="lead">' + c.lead + '</div><div class="num"><b data-count class="' +
      (number.length >= 7 ? "wide" : "") + '">' + number + '</b><span>' + unit + '</span></div>' +
      '<div class="conv">' + conversion().replace(" · ", '<span class="divider"> · </span>') + "</div></div>" +
      '<hr class="rule"><div class="items"><div class="hd"><span>' + c.items + "</span><span>" + c.qty + "</span></div>" +
      item("01", c.favAgent, fav ? fav.name : "—", fav ? (totals.tokens ? "Token " : "") + c.share + " " + pct(fav.share) + "%" : "", !!fav, fav ? fav.share : 0) +
      item("02", c.favModel, REPORT.favoriteModel, "", false, 0, REPORT.topModels.length ? c.favModelNote : c.noModel) +
      item("03", c.late, lateLabel(), "", false, 0, night.at ? "" : c.noNight) +
      item("04", c.eggs, phraseCounts(), c.eggsNote) +
      "</div>"
    );
  }

  function item(no, k, v, small, bar, share, note) {
    return '<div class="item"><div class="no">' + no + '</div><div><div class="k">' + k + "</div>" +
      (note ? '<div class="note">' + note + "</div>" : "") +
      (bar ? '<div class="bar"><i style="width:' + pct(share) + '%"></i></div>' : "") +
      '</div><div class="v"><b>' + v + "</b>" + (small ? '<small class="' + (bar ? "em" : "") + '">' + small + "</small>" : "") + "</div></div>";
  }

  function pageBurn() {
    const c = t();
    const parts = ["input", "output", "cacheRead", "cacheWrite"];
    const largest = parts.reduce((best, key) => totals[key] > totals[best] ? key : best);
    const grid = parts.map((key) => metric(c[key], totals.tokens ? fmtTokens(totals[key]) : "—")).join("");
    const amount = totals.tokens && zh() ? fmtTokens(totals.tokens) + " Token<br>都去哪了" : c.burnTitle;
    let detail = c.noTokens;
    if (totals.tokens) {
      const share = percent(totals[largest] / totals.tokens);
      detail = zh() ? c[largest] + "占了 " + share + "。" : c[largest] + " accounts for " + share + ". ";
      if (largest !== "output" && totals.output) {
        const output = percent(totals.output / totals.tokens);
        detail += zh() ? "AI 输出占 " + output + "。" : "Output takes " + output + ".";
      }
      if (totals.cacheRead || totals.cacheWrite) detail += "<br>" + c.cacheHit(pct(totals.cacheHitRate));
    }
    return receipt(
      chrome() +
      '<div class="mast"><div class="kicker">' + c.burnKicker + "</div><h1>" + amount + "</h1></div>" +
      '<div class="metric-grid">' + grid + "</div>" +
      '<div class="callout">' + detail + "</div>" +
      (totals.tokens ? '<div class="hero"><div class="lead">' + c.bill(money(totals.estimatedCostUsd)) +
        '</div><div class="fine-print">' + c.billNote + "</div></div>" : "") +
      (REPORT.tokenDataPartial ? '<div class="fine-print">' + c.partial + "</div>" : "")
    );
  }

  function metric(label, value) {
    return '<div class="metric"><small>' + label + "</small><b>" + value + "</b></div>";
  }

  function pagePrefs() {
    const c = t();
    const bars = REPORT.agentShares.map((a) => {
      const detail = a.sessions + " " + c.sessions + (a.tokens ? " · " + fmtTokens(a.tokens) : "");
      const share = a.tokens || !REPORT.totals.tokens ? percent(a.share) : "—";
      return '<div class="share-row"><div class="lab"><span>' + a.name +
        '</span><small>' + detail + '</small><span class="mono">' + share +
        '</span></div><div class="trackbar"><i style="width:' + (a.share * 100) + '%"></i></div></div>';
    }).join("");
    const models = REPORT.topModels.map((m, i) =>
      item(String(i + 1).padStart(2, "0"), m.name, fmtTokens(m.tokens), percent(m.share),
        false, 0, (m.agents || []).join(" · "))
    ).join("");
    const unassigned = REPORT.unattributedTokens
      ? item("—", c.unknown, fmtTokens(REPORT.unattributedTokens), percent(REPORT.unattributedTokens / REPORT.totals.tokens)) : "";
    const badge = zh() ? REPORT.loyalty.zh : REPORT.loyalty.en;
    const onlyAgent = REPORT.agentShares.length === 1 ? (zh() ? "只记到这一家" : "One agent recorded") : "";
    const onlyModel = REPORT.topModels.length === 1 ? (zh() ? "只记到 1 个有用量的模型" : "One model with recorded usage") : "";
    return receipt(
      chrome() +
      '<div class="mast"><div class="kicker">' + c.prefKicker + "</div><h1>" + c.prefTitle + "</h1></div>" +
      '<div class="rank-nav"><button type="button" data-rank="agents">Agent · ' + REPORT.agentShares.length +
      '</button><button type="button" data-rank="models">' + c.topModels + ' · ' + REPORT.topModels.length + ' ↓</button></div>' +
      '<div class="rankings" tabindex="0"><div id="agents">' + bars + "</div>" +
      (bars && totals.sessions > 3 ? '<div class="loyalty-wrap"><div class="loyalty">' + badge + "</div></div>" : "") +
      (onlyAgent ? '<div class="fine-print">' + onlyAgent + "</div>" : "") +
      '<div id="models" class="hd"><span>' + c.topModels + "</span><span>TOKENS</span></div>" +
      (onlyModel ? '<div class="fine-print">' + onlyModel + "</div>" : "") +
      (models || '<div class="empty">' + c.noModel + "</div>") + unassigned + "</div>"
    );
  }

  function pageRhythm() {
    const c = t();
    const hourly = REPORT.hourly;
    const max = Math.max(1, ...hourly);
    let nightCount = 0;
    const hours = hourly.map((n, h) => {
      const hot = h <= 5 || h >= 22;
      if (hot) nightCount += n;
      return '<span class="' + (hot ? "hot" : "") + '" style="height:' + (n / max) * 100 + '%" title="' + h + ':00 · ' + n + '"></span>';
    }).join("");
    const day = totals.tokens && REPORT.busiestDay;
    const week = totals.tokens && REPORT.busiestWeek;
    const dayLabel = day ? day.date.slice(5).replace("-", ".") : "—";
    const busiest = day && day.sessions ? dayLabel + " · " + day.sessions + (zh() ? " 场" : " starts") : dayLabel;
    let line = c.noNight;
    if (zh() && !night.at && totals.sessions > 3) line = "夜间零记录，作息比小票还规整。";
    if (night.at) {
      const share = percent(nightCount / hourly.reduce((sum, n) => sum + n, 0));
      line = zh() ? "夜间记录占 " + share : share + " of activity was at night";
      if (dayLabel === night.dateLabel) {
        line += zh() ? "<br>最忙的那天，也记下了最晚一笔。" : "<br>The latest entry fell on the busiest day.";
      }
    }
    return receipt(
      chrome() +
      '<div class="mast"><div class="kicker">' + c.rhythmKicker + "</div><h1>" + c.rhythmTitle + "</h1></div>" +
      '<div class="hours">' + hours + "</div>" +
      '<div class="hours-axis mono"><span>00</span><span>06</span><span>12</span><span>18</span><span>24</span></div>' +
      '<div class="hero">' + (night.at ? '<div class="num night-time"><b>' + lateLabel() +
        '</b></div><div class="lead">' + c.late + "</div>" : "") +
        '<div class="fine-print">' + (totals.sessions ? "22:00–06:00 · " : "") + line + "</div></div>" +
      '<div class="metric-grid">' +
      metric(c.streak, REPORT.longestStreakDays + " " + c.days) +
      metric(c.busyDay, busiest) +
      metric(c.busyWeek, week ? (zh() ? "第 " + Number(week.label.split("W")[1]) + " 周" : week.label) : "—") +
      metric(c.coverage, REPORT.coverageStart && REPORT.coverageEnd
        ? REPORT.coverageStart.slice(5).replace("-", ".") + " → " + REPORT.coverageEnd.slice(5).replace("-", ".") : "—") +
      "</div>" +
      (!REPORT.demo && totals.sessions ? '<div class="fine-print">' + (zh() ? REPORT.coverageNoteZh : REPORT.coverageNoteEn) + "</div>" : "")
    );
  }

  function phraseVerdict() {
    const polite = REPORT.politeCount;
    const fixes = REPORT.pushbackCount;
    const gap = Math.abs(polite - fixes);
    if (polite + fixes < 5) {
      return zh() ? "样本还少，先记账，暂时不分派。" : "Too few phrases to call it yet.";
    }
    if (polite >= fixes * 1.2) {
      return zh() ? "客气词多了 " + gap + " 次，情绪价值给足了。" : gap + " more polite phrases. Good manners on the house.";
    }
    if (fixes >= polite * 1.2) {
      return zh() ? "较真词多了 " + gap + " 次，这单 review 不好过。" : gap + " more fix phrases. You get the final say.";
    }
    return zh() ? "客气和较真，差不多五五开。" : "Polite and picky in almost equal measure.";
  }

  function pageEggs() {
    const c = t();
    const longest = REPORT.longestSession;
    let span = "—";
    if (longest) {
      const h = Math.floor(longest.minutes / 60);
      const duration = (h ? h + "h" : "") + longest.minutes % 60 + "m";
      span = duration + " · " + longest.turns + (zh() ? " 轮" : " turns");
    }
    return receipt(
      chrome() +
      '<div class="mast"><div class="kicker">' + c.collabKicker + "</div><h1>" + c.collabTitle + "</h1></div>" +
      '<div class="metric-grid">' +
      metric(c.thanks, String(REPORT.politeCount)) +
      metric(c.push, String(REPORT.pushbackCount)) +
      metric(c.avgTurns, REPORT.avgTurnsPerSession + c.rounds) +
      metric(c.marathon, span) +
      "</div>" +
      '<div class="callout">' + phraseVerdict() + "</div>" +
      '<div class="fine-print">' + c.durationNote + "</div>" +
      '<div class="fine-print">' + c.phraseNote + "</div>"
    );
  }

  function alsoEarned() {
    const extra = REPORT.persona.also || [];
    if (!extra.length) return "";
    return t().also + "　" + extra.map((p) => p[state.lang]).join(" · ");
  }

  function pagePersona() {
    const c = t();
    const name = REPORT.persona[state.lang];
    const line = zh() ? REPORT.persona.zhLine.replace("。", "。<br>") : REPORT.persona.enLine;
    const extra = alsoEarned();
    return receipt(
      chrome() +
      '<div class="mast"><div class="kicker">' + c.personaKicker + "</div></div>" +
      '<div class="persona-block"><h2>' + name + "</h2>" +
      '<div class="stamp thud"><div><b>' + c.verified + "</b><b>" + c.verified2 + "</b></div></div></div>" +
      '<p class="persona-line">' + line + "</p>" +
      (extra ? '<div class="also">' + extra + "</div>" : "") +
      '<hr class="rule solid">' +
      '<div class="items">' +
      item("01", c.favAgent, REPORT.favoriteAgent ? REPORT.favoriteAgent.name : "—", "") +
      item("02", "TOKENS", totals.tokens ? fmtTokens(totals.tokens) : "—", "") +
      (night.at ? item("03", c.late, lateLabel(), "") : item("03", c.sessionTotal, totals.sessions, "")) +
      "</div>" +
      projectFooter()
    );
  }

  function projectFooter(barcode = false) {
    const c = t();
    return '<div class="foot"><div class="qr">' + qrSvg(QR_URL) + '</div><div><div class="scan">' + c.scan +
      '</div><div class="priv"><b>●</b> ' + c.posterNote + "</div>" +
      (barcode ? '<div class="barcode">' + barcodeHtml() + '</div><div class="code">NO. ' + serialCode() + "</div>" : "") + "</div></div>";
  }

  function pagePoster() {
    const c = t();
    return receipt(
      chrome() +
      hostedBar() +
      '<div class="mast"><div class="kicker">' + c.posterKicker + "</div><h1>" + c.posterTitle + "</h1></div>" +
      '<img class="poster-preview" id="posterPreview" alt="poster preview">' +
      '<div class="actions"><button class="primary" type="button" id="downloadPoster">' + c.download + '</button><a class="star-link" href="' + QR_URL + '" target="_blank" rel="noopener">' + c.starBtn + "</a></div>" +
      '<div class="actions"><button type="button" id="redrawPoster">' + c.regen + "</button></div>" +
      projectFooter(true)
    );
  }

  const pages = [pageCover, pageSummary, pageBurn, pagePrefs, pageRhythm, pageEggs, pagePersona, pagePoster];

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
    document.body.classList.toggle("en", state.lang === "en");
    document.body.classList.toggle("hosted", !!window.__HOSTED__);
    document.documentElement.lang = state.lang === "en" ? "en" : "zh-CN";
    const track = document.getElementById("track");
    track.innerHTML = pages.map((fn) => '<section class="page">' + fn() + "</section>").join("");
    const dots = document.getElementById("dots");
    dots.innerHTML = pages.map((_, i) => '<i class="' + (i === state.page ? "on" : "") + '"></i>').join("");
    track.style.transform = "translateY(" + (-state.page * 12.5) + "%)";
    track.querySelectorAll("[data-receipt]").forEach(clipReceipt);
    bind();
    if (state.page === 7) drawPoster();
    if (state.page === 1) animateCounts();
  }

  function bind() {
    document.querySelectorAll("[data-phone]").forEach((btn) => btn.addEventListener("click", openPhone));
    document.querySelectorAll("[data-rank]").forEach((btn) => btn.addEventListener("click", () => {
      const target = document.getElementById(btn.dataset.rank);
      target.parentElement.scrollTop = target.offsetTop;
    }));
    document.querySelectorAll("[data-lang]").forEach((btn) => btn.addEventListener("click", toggleLang));
    document.querySelectorAll("[data-start]").forEach((btn) => btn.addEventListener("click", () => go(1)));
    document.querySelectorAll("[data-copy]").forEach((btn) => btn.addEventListener("click", async () => {
      const command = btn.closest(".hosted-bar").querySelector("code");
      try {
        await navigator.clipboard.writeText(command.textContent);
        btn.textContent = t().copied;
      } catch {
        window.getSelection().selectAllChildren(command);
      }
    }));
    const dl = document.getElementById("downloadPoster");
    const rd = document.getElementById("redrawPoster");
    if (dl) dl.addEventListener("click", downloadPoster);
    if (rd) rd.addEventListener("click", drawPoster);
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

  function go(n) {
    state.page = Math.max(0, Math.min(7, n));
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

    ctx.fillStyle = red;
    ctx.beginPath();
    ctx.arc(105, 115, 9, 0, Math.PI * 2);
    ctx.fill();
    const brand = "CODING WRAPPED · " + REPORT.year + (zh() ? " · 年度小票" : " · ANNUAL RECEIPT");
    print(brand, 132, 124, "27px " + mono, muted, "left", 642);
    if (REPORT.demo) {
      ctx.strokeStyle = muted;
      ctx.lineWidth = 2;
      ctx.strokeRect(794, 85, 188, 54);
      print(c.demo, 888, 121, "25px " + mono, muted, "center", 168);
    }
    rule(171, 2, muted, [10, 9]);

    print(c.personaKicker, 96, 242, "29px " + mono, muted);
    print(REPORT.persona[state.lang], 90, 365, "900 108px " + serif, ink, "left", 663);
    ctx.save();
    ctx.translate(876, 306);
    ctx.rotate(-12 * Math.PI / 180);
    ctx.strokeStyle = red;
    for (const radius of [99, 86]) {
      ctx.lineWidth = radius === 99 ? 6 : 3;
      ctx.beginPath();
      ctx.arc(0, 0, radius, 0, Math.PI * 2);
      ctx.stroke();
    }
    print(c.verified, 0, -10, "700 31px " + serif, red, "center", 130);
    print(c.verified2, 0, 43, "900 43px " + serif, red, "center", 132);
    ctx.restore();

    ctx.fillStyle = ink;
    ctx.font = "36px " + serif;
    const line = zh() ? REPORT.persona.zhLine : REPORT.persona.enLine;
    const end = wrapText(ctx, line, 96, 454, 888, 50, "left");
    if (alsoEarned()) print(alsoEarned(), 96, end + 58, "28px sans-serif", green);
    rule(643, 4);
    rule(652);
    const figures = [
      [night.at ? night.timeLabel : String(totals.sessions), night.at ? c.late + " · " + night.dateLabel : c.sessionTotal],
      [totals.tokens ? fmtTokens(totals.tokens) : "—", zh() ? "全年 Token" : "TOTAL TOKENS"],
    ];
    figures.forEach(([value, label], i) => {
      const center = i ? 772 : 308;
      print(value, center, 786, "600 109px " + mono, ink, "center", 411);
      print(label, center, 849, "29px sans-serif", muted, "center", 421);
    });
    ctx.fillStyle = "rgba(26,25,23,.25)";
    ctx.fillRect(539, 704, 2, 155);

    const agent = REPORT.favoriteAgent;
    const rows = [
      [c.favAgent, agent ? agent.name + " · " + pct(agent.share) + "%" : "—"],
      [c.favModel, REPORT.favoriteModel],
      [c.streak, REPORT.longestStreakDays + " " + c.days],
      [c.eggs, phraseCounts()],
    ];
    rows.forEach(([label, value], i) => {
      const y = 967 + i * 96;
      rule(y - 62, 2, "rgba(26,25,23,.2)");
      print("0" + (i + 1), 96, y, "25px " + mono, red);
      print(label, 157, y, "32px sans-serif", ink, "left", 284);
      print(value, 984, y, "600 35px " + mono, i === 3 ? green : ink, "right", 526);
    });
    rule(1290, 2, "rgba(26,25,23,.2)");
    print(conversion(), 540, 1365, "30px sans-serif", muted, "center");

    rule(1433, 3, muted, [14, 13]);
    ctx.fillStyle = "#E9E1D1";
    for (const x of [48, 1032]) {
      ctx.beginPath();
      ctx.arc(x, 1433, 24, 0, Math.PI * 2);
      ctx.fill();
    }
    drawQr(ctx, 96, 1484, 192);
    print(c.scan, 326, 1532, "700 34px sans-serif", ink, "left", 658);
    print(c.posterNote, 326, 1587, "26px sans-serif", green, "left", 658);
    if (REPORT.coverageStart && REPORT.coverageEnd) {
      const span = REPORT.coverageStart + " → " + REPORT.coverageEnd;
      print(c.coverage + "  " + span, 326, 1640, "23px " + mono, muted, "left", 658);
    }
    ctx.fillStyle = ink;
    let x = 96;
    barWidths.forEach((width, i) => {
      if (i % 2 === 0) ctx.fillRect(x, 1716, width * 4, 42);
      x += width * 4 + 3;
    });
    print("NO. " + serialCode(), 983, 1749, "24px " + mono, muted, "right", 343);
    print(c.closing, 540, 1821, "30px " + serif, ink, "center");

    state.posterUrl = canvas.toDataURL("image/png");
    const img = document.getElementById("posterPreview");
    if (img) img.src = state.posterUrl;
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

  function wrapText(ctx, text, x, y, maxWidth, lineHeight, align) {
    const latin = /[A-Za-z]/.test(text) && /\s/.test(text) && !/[\u3400-\u9fff]/.test(text);
    const parts = latin ? text.split(/(\s+)/) : text.split("");
    let line = "";
    let yy = y;
    ctx.textAlign = align || "center";
    for (const part of parts) {
      const test = line + part;
      if (ctx.measureText(test).width > maxWidth && line.trim()) {
        ctx.fillText(line.trimEnd(), x, yy);
        line = part.trimStart();
        yy += lineHeight;
      } else line = test;
    }
    if (line) ctx.fillText(line, x, yy);
    ctx.textAlign = "left";
    return yy;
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
    if (document.querySelector("dialog[open]") || e.target.closest(".rankings")) return;
    if (e.key === "ArrowDown" || e.key === "ArrowRight" || e.key === "PageDown") go(state.page + 1);
    if (e.key === "ArrowUp" || e.key === "ArrowLeft" || e.key === "PageUp") go(state.page - 1);
  });
  let startY = null;
  const viewport = document.getElementById("viewport");
  function canScroll(target) {
    const list = target.closest(".rankings");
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
