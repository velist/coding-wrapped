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
  const addresses = window.__LAN__ || [];

  const copy = {
    zh: {
      brand: "LOCAL · OFFLINE · " + REPORT.year,
      demo: "示例数据",
      kicker: "ANNUAL RECEIPT · 年度小票",
      title: REPORT.year + " Coding Agent<br>年度盘点",
      sub: "Your year, printed on paper.",
      start: "揭开这张小票",
      privacy: "本地生成 · 原始日志留在电脑上",
      phone: "手机查看",
      phoneTip: "手机连同一 Wi-Fi，用系统相机扫码。请保持电脑终端运行。",
      changeIp: "选择电脑的 Wi-Fi 地址",
      phoneHelp: "打不开时，试试其他地址或复制完整链接到浏览器。请检查 VPN、防火墙和访客网络隔离。",
      close: "关闭",
      empty: "这一年本地还没扫到 Coding Agent 记录。<br>在运行命令后加 <span class='mono'>--diagnose</span> 可核对各来源。",
      lead: "今年你和 AI 一起烧掉了",
      books: (n) => "≈ 写完 " + n + " 本《三体》",
      bill: (n) => "等效 API 账单 $" + n,
      items: "ITEM · 年度明细",
      qty: "QTY / DETAIL",
      favAgent: "最爱用的 Agent",
      favModel: "最喜欢的模型",
      favModelNote: "按已标明模型的 Token 用量排名",
      late: "最晚一次对话",
      lateNote: "世界睡了，你还在改 Bug",
      eggs: "协作彩蛋",
      eggsNote: "客气与较真，都记在账上",
      thanks: "次「谢谢」",
      push: "次「报错/不对」",
      share: "占比",
      burnKicker: "TOKEN BURN · 燃烧明细",
      burnTitle: "这张小票<br>记得很清楚",
      input: "INPUT",
      output: "OUTPUT",
      cacheRead: "CACHE READ",
      cacheWrite: "CACHE WRITE",
      cacheHit: (p) => "缓存命中率 " + p + "% · 上下文没有白烧",
      billNote: "按内置 2026 价目表离线估算，不是真实扣款。",
      prefKicker: "PREFERENCES · 口味鉴定",
      prefTitle: "你到底站哪边",
      topModels: "模型用量",
      unknown: "未标明模型",
      noModel: "日志中缺少可归属到具体模型的 Token 用量。",
      sessions: "次会话",
      rhythmKicker: "RHYTHM · 作息鉴定",
      rhythmTitle: "你几点还在<br>和 Agent 说话",
      streak: "最长连续开工",
      days: "天",
      busyDay: "最忙的一天",
      busyWeek: "最忙的一周",
      collabKicker: "EASTER EGGS · 协作彩蛋",
      collabTitle: "客气和较真<br>都记在账上",
      avgTurns: "平均每场回合",
      marathon: "最长马拉松",
      personaKicker: "YOUR " + REPORT.year + " PERSONA · 年度人设",
      verified: "年度",
      verified2: "认证",
      posterKicker: "SHARE · 9:16 海报",
      posterTitle: "把这一年<br>打印出来",
      download: "下载 PNG 海报",
      regen: "按当前语言重绘",
      scan: "扫码获取开源项目",
      coverage: "覆盖",
      partial: "部分记录缺少用量或无法读取。总量仅包含可读取的 Token。",
      nightLine: "世界睡了，你还在改 Bug",
      starPoster: "扫码生成你的年度小票 · 顺手点个 Star ⭐",
      starBtn: "喜欢的话去 GitHub 点个 Star ⭐",
      copyCmd: "复制命令",
      copied: "已复制",
      hostedHint: "下载源码后，在项目目录运行",
      agentsN: (n) => "检出 " + n + " 个 Agent",
      serial: "NO.",
    },
    en: {
      brand: "LOCAL · OFFLINE · " + REPORT.year,
      demo: "DEMO DATA",
      kicker: "ANNUAL RECEIPT · YEAR IN REVIEW",
      title: REPORT.year + " Coding Agent<br>Wrapped",
      sub: "Your year, printed on paper.",
      start: "Open the receipt",
      privacy: "Generated locally · raw logs stay on your computer",
      phone: "View on phone",
      phoneTip: "Use your phone camera on the same Wi-Fi. Keep the terminal running.",
      changeIp: "Computer’s Wi-Fi address",
      phoneHelp: "Try another address or open the full link in your browser. Check VPN, firewall and guest network isolation.",
      close: "Close",
      empty: "No local Coding Agent logs showed up for this year.<br>Add <span class='mono'>--diagnose</span> to check each source.",
      lead: "You and the agents burned",
      books: (n) => "≈ " + n + " copies of a doorstop novel",
      bill: (n) => "API-equivalent bill $" + n,
      items: "ITEM · YEAR LEDGER",
      qty: "QTY / DETAIL",
      favAgent: "Favorite agent",
      favModel: "Favorite model",
      favModelNote: "By tokens with a recorded model",
      late: "Latest night session",
      lateNote: "The world slept. You kept shipping.",
      eggs: "Collab easter eggs",
      eggsNote: "Polite and picky, both on the books",
      thanks: " thanks",
      push: " fix / error nudges",
      share: "share",
      burnKicker: "TOKEN BURN · THE TAB",
      burnTitle: "The receipt<br>kept score",
      input: "INPUT",
      output: "OUTPUT",
      cacheRead: "CACHE READ",
      cacheWrite: "CACHE WRITE",
      cacheHit: (p) => "Cache hit rate " + p + "% · the context window earned its keep",
      billNote: "Offline estimate from the built-in 2026 price table. Not a real invoice.",
      prefKicker: "PREFERENCES · HOUSE STYLE",
      prefTitle: "Where your loyalty landed",
      topModels: "Models",
      unknown: "Model not recorded",
      noModel: "No token counts with a recorded model.",
      sessions: "sessions",
      rhythmKicker: "RHYTHM · AFTER HOURS",
      rhythmTitle: "When you were still<br>talking to the agent",
      streak: "Longest streak",
      days: "days",
      busyDay: "Busiest day",
      busyWeek: "Busiest week",
      collabKicker: "EASTER EGGS · PAIRING NOTES",
      collabTitle: "Thanks and nitpicks<br>both made the ledger",
      avgTurns: "Avg turns / session",
      marathon: "Longest marathon",
      personaKicker: "YOUR " + REPORT.year + " PERSONA",
      verified: "YEAR",
      verified2: "SEAL",
      posterKicker: "SHARE · 9:16 POSTER",
      posterTitle: "Print the year<br>and take it with you",
      download: "Download PNG poster",
      regen: "Redraw in this language",
      scan: "Scan for the open-source project",
      coverage: "Coverage",
      partial: "Some records were unreadable or missing usage. Totals include only reported tokens.",
      nightLine: "The world slept. You kept shipping.",
      starPoster: "Scan to run yours · Star on GitHub ⭐",
      starBtn: "Enjoyed this? Star on GitHub ⭐",
      copyCmd: "Copy command",
      copied: "Copied",
      hostedHint: "Download the source and run in the project directory",
      agentsN: (n) => n + " agents detected",
      serial: "NO.",
    },
  };

  if (window.__HOSTED__) {
    copy.zh.privacy = "示例预览 · 真实年度小票请在本机生成";
    copy.en.privacy = "Sample preview · generate the real receipt on your machine";
    copy.zh.brand = "DEMO · SAMPLE · " + REPORT.year;
    copy.en.brand = "DEMO · SAMPLE · " + REPORT.year;
  }

  const t = () => copy[state.lang];
  const zh = () => state.lang === "zh";

  function fmtTokens(n) {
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

  function barcodeHtml() {
    const widths = [2,1,1,3,1,2,1,1,2,3,1,1,1,2,2,1,3,1,2,1,1,1,2,1,3,2,1,1,2,1,1,3,1,2,2,1,1,1,3,1,2,1,2,1,1,2,3,1,1,2,1,1,2,1,3,1];
    return widths.map((w, i) => '<span style="display:block;width:' + w + "px;margin-right:" + (i % 3 === 0 ? 2 : 1) + "px;background:" + (i % 2 === 0 ? "#1A1917" : "transparent") + '"></span>').join("");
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
      '</div><code>npm ci\nnode dist/cli.js --lan</code></div><button type="button" data-copy>' +
      c.copyCmd + '</button><a class="star-link" href="' + QR_URL + '" target="_blank" rel="noopener">' +
      c.starBtn + "</a></div>";
  }

  function serialCode() {
    const night = (REPORT.latestNight.dateLabel || "0000").replace(".", "");
    const time = (REPORT.latestNight.timeLabel || "0000").replace(":", "");
    return REPORT.year + " · " + night + " · " + time + " · " + fmtTokens(REPORT.totals.tokens);
  }

  function pageCover() {
    const c = t();
    const stamps = (REPORT.agentsDetected || []).map((a) => '<span class="agent-stamp">' + a.label + "</span>").join("");
    const empty = !REPORT.demo && REPORT.totals.sessions === 0;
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
      (addresses.length ? '<button class="cta phone" type="button" data-phone>' + c.phone + "</button>" : "") +
      "</div>"
    );
  }

  function pageSummary() {
    const c = t();
    const fav = REPORT.favoriteAgent;
    return receipt(
      chrome() +
      '<div class="hero"><div class="lead">' + c.lead + '</div><div class="num"><b data-count="' + REPORT.totals.tokens + '">' + fmtTokens(REPORT.totals.tokens) + '</b><span>TOKENS</span></div>' +
      '<div class="conv">' + c.books(REPORT.totals.booksSanti) + " ◆ " + c.bill(money(REPORT.totals.estimatedCostUsd)) + "</div></div>" +
      '<hr class="rule"><div class="items"><div class="hd"><span>' + c.items + "</span><span>" + c.qty + "</span></div>" +
      item("01", c.favAgent, fav ? fav.name : "—", fav ? c.share + " " + pct(fav.share) + "%" : "", true, fav ? fav.share : 0) +
      item("02", c.favModel, REPORT.favoriteModel, REPORT.topModels.length ? "TOP MODEL" : "", false, 0,
        REPORT.topModels.length ? c.favModelNote : c.noModel) +
      item("03", c.late, REPORT.latestNight.dateLabel + " · " + REPORT.latestNight.timeLabel, "LATEST NIGHT", false, 0,
        REPORT.latestNight.at ? c.lateNote : "") +
      '<div class="item"><div class="no">04</div><div><div class="k">' + c.eggs + '</div><div class="note">' + c.eggsNote + '</div></div><div class="v"><b style="color:#1D6B4E">' + REPORT.politeCount + c.thanks + '</b><small style="color:#D94326;font-weight:600">' + REPORT.pushbackCount + c.push + "</small></div></div>" +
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
    const hit = pct(REPORT.totals.cacheHitRate);
    return receipt(
      chrome() +
      '<div class="mast"><div class="kicker">' + c.burnKicker + "</div><h1>" + c.burnTitle + "</h1></div>" +
      '<div class="metric-grid">' +
      metric(c.input, fmtTokens(REPORT.totals.input)) +
      metric(c.output, fmtTokens(REPORT.totals.output)) +
      metric(c.cacheRead, fmtTokens(REPORT.totals.cacheRead)) +
      metric(c.cacheWrite, fmtTokens(REPORT.totals.cacheWrite)) +
      "</div>" +
      '<div class="callout">' + c.cacheHit(hit) + "</div>" +
      '<div class="hero"><div class="lead">' + c.bill(money(REPORT.totals.estimatedCostUsd)) + '</div><div class="note" style="margin-top:8px;color:#66625A;font-size:12px">' + c.billNote + "</div></div>" +
      (REPORT.tokenDataPartial ? '<div class="empty">' + c.partial + "</div>" : "")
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
    return receipt(
      chrome() +
      '<div class="mast"><div class="kicker">' + c.prefKicker + "</div><h1>" + c.prefTitle + "</h1></div>" +
      '<div class="rank-nav"><button type="button" data-rank="agents">Agent · ' + REPORT.agentShares.length +
      '</button><button type="button" data-rank="models">' + c.topModels + ' · ' + REPORT.topModels.length + ' ↓</button></div>' +
      '<div class="rankings" tabindex="0"><div id="agents">' + bars + "</div>" +
      (bars ? '<div class="loyalty-wrap"><div class="loyalty">' + badge + "</div></div>" : "") +
      '<div id="models" class="hd"><span>' + c.topModels + "</span><span>TOKENS</span></div>" +
      (models || '<div class="empty">' + c.noModel + "</div>") + unassigned + "</div>"
    );
  }

  function pageRhythm() {
    const c = t();
    const max = Math.max(1, ...(REPORT.hourly || [1]));
    const hours = (REPORT.hourly || []).map((n, h) => {
      const hot = h <= 5 || h >= 23;
      return '<span class="' + (hot ? "hot" : "") + '" style="height:' + Math.max(4, (n / max) * 100) + '%" title="' + h + '"></span>';
    }).join("");
    return receipt(
      chrome() +
      '<div class="mast"><div class="kicker">' + c.rhythmKicker + "</div><h1>" + c.rhythmTitle + "</h1></div>" +
      '<div class="hours">' + hours + "</div>" +
      '<div class="hero"><div class="num"><b style="font-size:42px">' + REPORT.latestNight.dateLabel + " · " + REPORT.latestNight.timeLabel +
      "</b></div><div class='lead'>" + (REPORT.latestNight.at ? c.nightLine : c.late) + "</div></div>" +
      '<div class="metric-grid">' +
      metric(c.streak, REPORT.longestStreakDays + " " + c.days) +
      metric(c.busyDay, REPORT.busiestDay ? REPORT.busiestDay.date : "—") +
      metric(c.busyWeek, REPORT.busiestWeek ? REPORT.busiestWeek.label : "—") +
      metric(c.coverage, (REPORT.coverageStart || "—") + "<br>" + (REPORT.coverageEnd || "—")) +
      "</div>"
    );
  }

  function pageEggs() {
    const c = t();
    return receipt(
      chrome() +
      '<div class="mast"><div class="kicker">' + c.collabKicker + "</div><h1>" + c.collabTitle + "</h1></div>" +
      '<div class="metric-grid">' +
      metric(zh() ? "谢谢 / 请" : "Thanks / please", String(REPORT.politeCount)) +
      metric(zh() ? "报错 / 不对" : "Fix / error", String(REPORT.pushbackCount)) +
      metric(c.avgTurns, String(REPORT.avgTurnsPerSession)) +
      metric(c.marathon, REPORT.longestSession ? REPORT.longestSession.turns + " · " + REPORT.longestSession.minutes + "m" : "—") +
      "</div>" +
      '<div class="callout">' + (zh() ? "只统计次数，不展示原文、路径或代码。" : "Counts only. No prompts, paths, or code leave the ledger.") + "</div>"
    );
  }

  function pagePersona() {
    const c = t();
    const name = zh() ? REPORT.persona.zh : REPORT.persona.en;
    const line = zh() ? REPORT.persona.zhLine : REPORT.persona.enLine;
    return receipt(
      chrome() +
      '<div class="mast"><div class="kicker">' + c.personaKicker + "</div></div>" +
      '<div class="persona-block"><div><h2>' + name + "</h2><p>" + line + "</p></div>" +
      '<div class="stamp thud"><div><b>' + c.verified + "</b><b>" + c.verified2 + "</b><span>VERIFIED</span></div></div></div>" +
      '<hr class="rule solid">' +
      '<div class="items">' +
      item("01", c.favAgent, REPORT.favoriteAgent ? REPORT.favoriteAgent.name : "—", "") +
      item("02", "TOKENS", fmtTokens(REPORT.totals.tokens), "") +
      item("03", c.late, REPORT.latestNight.timeLabel, REPORT.latestNight.dateLabel) +
      "</div>" +
      '<div class="foot"><div class="qr">' + qrSvg(QR_URL) + '</div><div><div class="scan">' + c.scan + '</div><div class="priv"><b>●</b> ' + c.privacy + "</div></div></div>"
    );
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
      '<div class="foot"><div class="qr">' + qrSvg(QR_URL) + '</div><div><div class="scan">' + c.scan + '</div><div class="priv"><b>●</b> ' + c.privacy + '</div><div class="barcode">' + barcodeHtml() + '</div><div class="code">NO. ' + REPORT.year + " · " + (REPORT.latestNight.dateLabel || "").replace(".", "") + " · " + (REPORT.latestNight.timeLabel || "").replace(":", "") + " · " + fmtTokens(REPORT.totals.tokens) + "</div></div></div>"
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
    animateCounts();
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
      '">×</button></form><p>' + c.phoneTip + '</p><div class="phone-qr"></div>' +
      '<label>' + c.changeIp + '<select></select></label><a class="mono"></a><p>' + c.phoneHelp + "</p>";
    const select = dialog.querySelector("select");
    const link = dialog.querySelector("a");
    for (const ip of addresses) select.add(new Option(ip, ip));
    if (addresses.length === 1) select.parentElement.hidden = true;
    function update() {
      const url = new URL(location.href);
      url.hostname = select.value;
      link.href = url.href;
      link.textContent = url.href;
      dialog.querySelector(".phone-qr").innerHTML = qrSvg(url.href);
    }
    select.addEventListener("change", update);
    dialog.addEventListener("close", () => dialog.remove());
    update();
    document.body.append(dialog);
    dialog.showModal();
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
      const target = Number(el.getAttribute("data-count") || 0);
      const start = performance.now();
      const tick = (now) => {
        const p = Math.min(1, (now - start) / 900);
        el.textContent = fmtTokens(target * (1 - Math.pow(1 - p, 3)));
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
    ctx.fillStyle = "#1A1917";
    ctx.font = "28px 'JetBrains Mono', Menlo, monospace";
    ctx.fillStyle = "#D94326";
    ctx.beginPath(); ctx.arc(96, 110, 8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#66625A";
    ctx.fillText(c.brand, 118, 118);
    if (REPORT.demo) {
      ctx.font = "22px sans-serif";
      const label = c.demo;
      const padX = 16;
      const boxW = Math.ceil(ctx.measureText(label).width) + padX * 2;
      const boxH = 40;
      const boxX = 984 - boxW;
      const boxY = 86;
      ctx.strokeStyle = "rgba(26,25,23,.28)";
      ctx.strokeRect(boxX, boxY, boxW, boxH);
      ctx.fillStyle = "#66625A";
      ctx.textAlign = "center";
      ctx.fillText(label, boxX + boxW / 2, boxY + 27);
      ctx.textAlign = "left";
    }
    ctx.fillStyle = "#66625A";
    ctx.font = "22px 'JetBrains Mono', Menlo, monospace";
    ctx.textAlign = "center";
    ctx.fillText(c.kicker, 540, 190);
    ctx.fillStyle = "#1A1917";
    ctx.font = "700 58px 'Noto Serif CJK SC', 'Songti SC', serif";
    ctx.textAlign = "center";
    if (zh()) {
      ctx.fillText(REPORT.year + " Coding Agent", 540, 268);
      ctx.fillText("年度盘点", 540, 338);
    } else {
      ctx.fillText(REPORT.year + " Coding Agent", 540, 268);
      ctx.fillText("Wrapped", 540, 338);
    }
    ctx.font = "italic 28px Palatino, serif";
    ctx.fillStyle = "#66625A";
    ctx.fillText(c.sub, 540, 390);
    ctx.strokeStyle = "#1A1917";
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(96, 430); ctx.lineTo(984, 430); ctx.stroke();
    ctx.fillStyle = "#66625A";
    ctx.font = "28px sans-serif";
    ctx.fillText(c.lead, 540, 490);
    ctx.fillStyle = "#1A1917";
    ctx.font = "120px Palatino, serif";
    ctx.fillText(fmtTokens(REPORT.totals.tokens), 500, 620);
    ctx.fillStyle = "#D94326";
    ctx.font = "28px 'JetBrains Mono', Menlo, monospace";
    ctx.fillText("TOKENS", 760, 600);
    ctx.fillStyle = "#1A1917";
    ctx.font = "24px sans-serif";
    ctx.fillText(c.books(REPORT.totals.booksSanti), 540, 668);
    ctx.fillText(c.bill(money(REPORT.totals.estimatedCostUsd)), 540, 702);

    const rows = [
      ["01", c.favAgent, REPORT.favoriteAgent ? REPORT.favoriteAgent.name : "—", REPORT.favoriteAgent ? c.share + " " + pct(REPORT.favoriteAgent.share) + "%" : ""],
      ["02", c.favModel, REPORT.favoriteModel, REPORT.topModels.length ? "TOP MODEL" : ""],
      ["03", c.late, REPORT.latestNight.dateLabel + " · " + REPORT.latestNight.timeLabel, "LATEST NIGHT"],
      ["04", c.eggs, REPORT.politeCount + c.thanks, REPORT.pushbackCount + c.push],
    ];
    ctx.textAlign = "left";
    rows.forEach((row, i) => {
      const y = 790 + i * 108;
      ctx.strokeStyle = "rgba(26,25,23,.12)";
      ctx.beginPath(); ctx.moveTo(96, y - 36); ctx.lineTo(984, y - 36); ctx.stroke();
      ctx.fillStyle = "#D94326";
      ctx.font = "24px 'JetBrains Mono', Menlo, monospace";
      ctx.fillText(row[0], 96, y);
      ctx.fillStyle = "#1A1917";
      ctx.font = "30px sans-serif";
      ctx.fillText(row[1], 150, y);
      ctx.textAlign = "right";
      ctx.font = "600 32px 'JetBrains Mono', Menlo, monospace";
      ctx.fillText(row[2], 984, y, 525);
      ctx.fillStyle = "#1D6B4E";
      ctx.font = "22px sans-serif";
      ctx.fillText(row[3], 984, y + 32);
      ctx.textAlign = "left";
    });

    ctx.fillStyle = "#8A857B";
    ctx.font = "20px 'JetBrains Mono', Menlo, monospace";
    ctx.fillText(c.personaKicker, 96, 1220);
    ctx.fillStyle = "#1A1917";
    ctx.font = "700 48px 'Noto Serif CJK SC', serif";
    ctx.fillText(zh() ? REPORT.persona.zh : REPORT.persona.en, 96, 1284);
    ctx.fillStyle = "#66625A";
    ctx.font = "26px 'Noto Serif CJK SC', serif";
    wrapText(ctx, zh() ? REPORT.persona.zhLine : REPORT.persona.enLine, 96, 1336, 680, 34, "left");

    ctx.save();
    ctx.translate(900, 1280);
    ctx.rotate(-12 * Math.PI / 180);
    ctx.strokeStyle = "#D94326";
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(0, 0, 70, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, 0, 58, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = "#D94326";
    ctx.textAlign = "center";
    ctx.font = "700 28px 'Noto Serif CJK SC', serif";
    ctx.fillText(c.verified, 0, -6);
    ctx.fillText(c.verified2, 0, 26);
    ctx.restore();

    ctx.strokeStyle = "#1A1917";
    ctx.beginPath(); ctx.moveTo(96, 1420); ctx.lineTo(984, 1420); ctx.stroke();
    drawQr(ctx, 96, 1460, 150);
    ctx.textAlign = "left";
    ctx.fillStyle = "#1A1917";
    ctx.font = "700 26px sans-serif";
    const starBottom = wrapText(ctx, c.starPoster, 270, 1500, 700, 32, "left");
    ctx.fillStyle = "#1D6B4E";
    ctx.font = "22px sans-serif";
    ctx.fillText("●  " + c.privacy, 270, starBottom + 36);
    ctx.fillStyle = "#8A857B";
    ctx.font = "20px 'JetBrains Mono', Menlo, monospace";
    ctx.fillText((REPORT.coverageStart || "") + "  →  " + (REPORT.coverageEnd || ""), 270, starBottom + 68);
    ctx.fillText("NO. " + REPORT.year + " · " + fmtTokens(REPORT.totals.tokens), 270, starBottom + 100);
    ctx.fillStyle = "#66625A";
    ctx.font = "20px sans-serif";
    ctx.fillText(zh() ? REPORT.coverageNoteZh : REPORT.coverageNoteEn, 96, 1700);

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
})();
