import assert from "node:assert/strict";
import test from "node:test";
import { demoReport } from "../src/demo.js";
import { composeReceipt } from "../src/receipt.js";
import { buildReport } from "../src/stats.js";
import { finishReport } from "../src/persona.js";
import { assertReportPrivacy } from "../src/privacy.js";

function order(tokens: number, shares: number[], cache = 0, speaker = "Kimi K2.5") {
  const r = demoReport();
  r.busiestDay = { date: "2026-07-23", sessions: 3, tokens: Math.round(tokens * .1) };
  r.hourly.fill(0);
  r.hourly[4] = 90;
  r.hourly[10] = 10;
  r.latestNight = { at: "2026-09-22T04:08:00", dateLabel: "09.22", timeLabel: "04:08", hour: 4 };
  r.longestStreakDays = cache ? 30 : 2;
  r.politeCount = cache ? 15 : 8;
  r.pushbackCount = cache ? 15 : 25;
  const cacheRead = Math.round(tokens * cache);
  const input = Math.round((tokens - cacheRead) * .5);
  Object.assign(r.totals, {
    tokens, input, output: tokens - cacheRead - input, cacheRead, cacheWrite: 0,
    cacheHitRate: cacheRead / (cacheRead + input), booksSanti: Math.round(tokens / 803000),
  });
  r.agentShares = [{ ...r.agentShares[0], sessions: r.totals.sessions, tokens, share: 1 }];
  r.favoriteAgent = r.agentShares[0];
  r.agentsDetected = r.agentsDetected.slice(0, 1);
  r.topModels = shares.map((share, i) => ({
    name: i ? "Model " + i : speaker, tokens: Math.round(tokens * share), share, agents: ["Claude Code"],
  }));
  r.unattributedTokens = tokens - r.topModels.reduce((n, m) => n + m.tokens, 0);
  r.favoriteModel = speaker;
  return finishReport(r);
}

test("same title, six different bills and summaries without randomness", () => {
  const mix = [.25, .22, .18, .15, .12, .08];
  const scenarios = [demoReport(), order(640000, [1]), order(148600000, [1], 0, "Claude Opus 4.5"),
    order(148600000, [1], .88, "Claude Opus 4.5"), order(148600000, mix, .88), order(12e8, mix, .88)];
  assert.ok(scenarios.every(r => r.persona.id === "night-foreman"));
  assert.match(scenarios[1].persona.zhLine, /早餐铺/);
  for (const lang of ["zh", "en"] as const) {
    const copy = scenarios.map(r => composeReceipt(r, lang));
    assert.equal(new Set(copy.map(c => c.quote)).size, scenarios.length);
    assert.equal(new Set(copy.map(c => c.manager)).size, scenarios.length);
    assert.equal(new Set(copy.map(c => c.tags.join("/"))).size, scenarios.length);
    assert.deepEqual(copy, scenarios.map(r => composeReceipt(r, lang)));
    assert.deepEqual(assertReportPrivacy(copy), []);
  }
});

test("token tiers change only at the specified boundaries", () => {
  const amounts = [999999, 1e6, 1e7, 5e7, 1e8, 5e8];
  assert.deepEqual(amounts.map(n => composeReceipt(order(n,[1]), "zh").tier),
    ["试吃装", "小炒", "熟客", "VIP", "大股东", "董事会"]);
});

test("model stamps use known amounts, withhold verdicts at 30% missing, and separate agent evidence", () => {
  const s = composeReceipt(demoReport(), "zh");
  assert.equal(s.model.badge, "主副驾");
  assert.match(s.model.split, /全部 53%.*未标明 61%/);
  assert.match(s.model.reuse, /Sonnet.*Claude Code、Cursor/);
  assert.match(s.model.line, /Opus.*7940 万.*Sonnet.*3120 万/);
  const split = (shares: number[]) => composeReceipt(order(1e7, shares), "zh").model;
  assert.equal(split([.4, .38, .22]).badge, "双开");
  assert.equal(split([.32, .31, .22, .15]).badge, "端水大师");
  assert.equal(split([.71]).badge, "一模到底");
  assert.equal(split([.7]).badge, "");
  assert.equal(split([]).badge, "");
  const unlinked = order(1e7, [1]);
  unlinked.agentShares.push({id: "codex", name: "Codex CLI", share: 0, sessions: 1, tokens: 0});
  assert.equal(composeReceipt(unlinked, "zh").model.link, "");
  unlinked.topModels[0].agents.push("Codex CLI");
  assert.equal(composeReceipt(unlinked, "zh").model.link, "换壳不换芯");
});

test("missing data cannot invent a spending tier, dialogue ratio or usage badge", () => {
  const partial = demoReport();
  partial.tokenDataPartial = true;
  const noPair = finishReport(partial, { prompts: 0, turns: 0 });
  for (const r of [noPair, buildReport([], 2026)]) {
    const c = composeReceipt(r, "zh");
    assert.equal(c.tier, "");
    assert.equal(c.ratio, 0);
    assert.equal(c.usage, "");
    assert.equal(c.model.badge, "");
    assert.doesNotMatch(JSON.stringify(c), /NaN|undefined|Infinity/);
  }
  const paired = finishReport(partial, { prompts: 5, turns: 11 });
  assert.equal(composeReceipt(paired,"zh").ratio, 2.2);
});

test("a tie is labeled, missing hours can wrap past midnight and secondary titles keep evidence", () => {
  const demo = demoReport();
  assert.deepEqual(demo.persona.also?.map(a=>a.zh), ["超长待机","Token 大户"]);
  assert.match(demo.persona.also![0].zhLine, /86 轮.*34 分钟/);
  const day = composeReceipt(demo,"zh");
  assert.equal(day.time.h,3);
  assert.equal(day.time.same,true);
  assert.match(day.time.gap,/04:00–05:59/);
  demo.hourly.fill(1);
  demo.hourly[0]=demo.hourly[23]=0;
  assert.match(composeReceipt(demo,"zh").time.gap,/23:00–00:59/);
  assert.match(composeReceipt(demo,"zh").time.peak,/并列/);
});

