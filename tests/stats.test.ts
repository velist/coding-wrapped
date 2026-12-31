import assert from "node:assert/strict";
import test from "node:test";
import { demoReport } from "../src/demo.js";
import { renderHtml } from "../src/html.js";
import { pickPersona } from "../src/persona.js";
import { assertReportPrivacy, looksSensitive } from "../src/privacy.js";
import { estimateCostUsd, priceFor } from "../src/pricing.js";
import { buildReport, dedupeSessions } from "../src/stats.js";
import type { AdapterScan, SessionRecord } from "../src/types.js";

test("night titles need repeat activity and quote the recorded time", () => {
  const report = demoReport();
  report.latestNight = { at: "2026-08-14T23:54:00", dateLabel: "08.14", timeLabel: "23:54", hour: 23 };
  report.hourly = Array(24).fill(0);
  report.hourly[23] = 1;
  assert.notEqual(pickPersona(report).id, "night-resident");
  report.hourly[23] = 20;
  const persona = pickPersona(report);
  assert.equal(persona.id, "night-resident");
  assert.match(persona.zhLine, /23:54/);
  report.hourly[10] = 100;
  assert.notEqual(pickPersona(report).id, "night-resident");
});

test("sparse history and partial totals cannot produce strong usage claims", () => {
  const report = demoReport();
  report.totals.sessions = 3;
  assert.equal(pickPersona(report).id, "trial");
  report.totals.sessions = 6;
  report.hourly.fill(0);
  report.longestSession = null;
  report.longestStreakDays = 1;
  report.totals.prompts = 0;
  report.totals.cacheHitRate = 0.97;
  report.agentShares = report.agentShares.slice(0, 1);
  report.tokenDataPartial = true;
  assert.equal(pickPersona(report).id, "steady");
  report.totals.sessions = 40;
  assert.equal(pickPersona(report).id, "steady");
  report.tokenDataPartial = false;
  assert.equal(pickPersona(report).id, "cache-architect");
});

test("model diversity uses only attributed tokens when testing for a dominant model", () => {
  const report = demoReport();
  report.totals.sessions = 8;
  report.hourly.fill(0);
  report.longestSession = null;
  report.longestStreakDays = 1;
  report.totals.prompts = 0;
  report.agentShares = report.agentShares.slice(0, 1);
  report.totals.tokens = 1000;
  report.topModels = [401, 70, 20, 9].map((tokens, i) => ({
    name: "Model " + i, tokens, agents: ["Cursor"], share: tokens / 1000,
  }));
  report.unattributedTokens = 500;
  assert.equal(pickPersona(report).id, "steady");
  report.topModels[0].tokens = 90;
  report.topModels[0].share = 0.09;
  report.unattributedTokens = 811;
  assert.equal(pickPersona(report).id, "steady");
});

test("stats aggregate tokens, favorite agent, and late night", () => {
  const scan: AdapterScan = {
    id: "claude-code",
    label: "Claude Code",
    detected: true,
    warnings: [],
    coverageStart: Date.parse("2026-08-14T03:47:00"),
    coverageEnd: Date.parse("2026-08-14T03:47:00"),
    sessions: [
      {
        agent: "claude-code",
        sessionKey: "s",
        startedAt: Date.parse("2026-08-14T03:47:00"),
        endedAt: Date.parse("2026-08-14T04:10:00"),
        model: "claude-opus-4-5",
        tokens: { input: 1000, output: 200, cacheRead: 800, cacheWrite: 50 },
        turns: 4,
        prompts: 2,
        polite: 3,
        pushback: 1,
        activity: [Date.parse("2026-08-14T03:47:00")],
      },
    ],
  };
  const report = buildReport([scan], 2026);
  assert.equal(report.totals.tokens, 2050);
  assert.equal(report.favoriteAgent?.name, "Claude Code");
  assert.equal(report.favoriteModel, "Claude Opus 4.5");
  assert.equal(report.latestNight.timeLabel, "03:47");
  assert.equal(report.persona.id, "trial");
  assert.equal(report.totals.booksSanti, 0);
  assert.equal(report.politeCount, 3);
  assert.equal(assertReportPrivacy(report).length, 0);

  const start = scan.sessions[0].startedAt;
  scan.sessions.push({
    ...scan.sessions[0], sessionKey: "long", turns: 2, endedAt: start + 120 * 60_000,
  });
  assert.deepEqual(buildReport([scan], 2026).longestSession, { turns: 2, minutes: 120 });
});

test("demo report matches the reference receipt numbers and stays private", () => {
  const report = demoReport(2026);
  assert.equal(report.demo, true);
  assert.equal(report.totals.tokens, 148_600_000);
  assert.equal(report.totals.booksSanti, 185);
  assert.equal(report.totals.estimatedCostUsd, 489.25);
  assert.equal(report.spend?.peakMonth, 10);
  assert.equal(report.spend?.unpriced.missingModelTokens, 19_400_000);
  assert.equal(report.favoriteAgent?.share, 0.68);
  assert.equal(report.persona.zh, "凌晨终端常驻");
  assert.match(report.persona.zhLine, /41%.*08.14 03:47/);
  assert.deepEqual(report.persona.also?.map((p) => p.zh), ["算力重仓户", "长线马拉松"]);
  assert.equal(report.loyalty.id, "commander");
  const html = renderHtml(report);
  assert.equal(html.includes("148600000") || html.includes("148.6"), true);
  assert.equal(html.includes("https://github.com/velist/coding-wrapped"), true);
  assert.equal(html.includes("cdn."), false);
  assert.equal(looksSensitive("/home/ubuntu/secret"), true);
});

test("prompt personas require both sides of a conversation to have been recorded", () => {
  const at = new Date(2026, 2, 1, 11).getTime();
  const scan: AdapterScan = {
    id: "codex", label: "Codex CLI", detected: true, warnings: [], coverageStart: at, coverageEnd: at,
    sessions: Array.from({ length: 4 }, (_, n) => ({
      agent: "codex", sessionKey: String(n), startedAt: at, endedAt: at, activity: [at], model: "",
      tokens: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 },
      prompts: n < 2 ? 50 : 0, turns: n < 2 ? 0 : 200, polite: 0, pushback: 0,
    })),
  };
  assert.equal(buildReport([scan], 2026).persona.id, "steady");
  scan.sessions[0].turns = 180;
  scan.sessions[1].turns = 190;
  const persona = buildReport([scan], 2026).persona;
  assert.equal(persona.id, "vibe-native");
  assert.match(persona.zhLine, /100 条.*370 轮/);
});

test("pricing table estimates a positive offline bill", () => {
  const cost = estimateCostUsd("claude-opus-4-5", {
    input: 1_000_000,
    output: 1_000_000,
    cacheRead: 1_000_000,
    cacheWrite: 0,
  });
  assert.equal(cost > 0, true);
});

test("Magpie's Anthropic 1-hour cache writes use the 1-hour public rate", () => {
  const fiveMinute = estimateCostUsd("claude-sonnet-4-5", {
    input: 0, output: 0, cacheRead: 0, cacheWrite: 1_000_000,
  });
  const oneHour = estimateCostUsd("claude-sonnet-4-5", {
    input: 0, output: 0, cacheRead: 0, cacheWrite: 1_000_000, cacheWrite1h: 1_000_000,
  });
  assert.equal(fiveMinute, 3.75);
  assert.equal(oneHour, 6);
});

test("unknown model ids remain outside the spend estimate", () => {
  assert.equal(priceFor("some-new-model-2099"), null);
  const at = Date.parse("2026-03-14T12:00:00Z");
  const scan: AdapterScan = {
    id: "codex", label: "Codex CLI", detected: true, warnings: [], coverageStart: at, coverageEnd: at,
    sessions: [{
      agent: "codex", sessionKey: "unknown", startedAt: at, endedAt: at, activity: [at], model: "some-new-model-2099",
      tokens: { input: 1000, output: 200, cacheRead: 300, cacheWrite: 0 }, turns: 1, prompts: 1, polite: 0, pushback: 0,
    }],
  };
  const report = buildReport([scan], 2026);
  assert.equal(report.totals.estimatedCostUsd, 0);
  assert.equal(report.spend?.unpriced.unlistedModelTokens, 1500);
  assert.equal(report.spend?.monthly[2].tokens, 1500);
});

test("native totals suppress exact Magpie and CC Switch rollup mirrors", () => {
  const at = Date.parse("2026-05-01T12:00:00Z");
  const native: SessionRecord = {
    agent: "opencode", sessionKey: "native", source: "native", startedAt: at, endedAt: at,
    model: "deepseek-v4-flash-free", modelUsage: new Map([
      ["deepseek-v4-flash-free", { input: 900, output: 100, cacheRead: 0, cacheWrite: 0 }],
    ]),
    tokens: { input: 900, output: 100, cacheRead: 0, cacheWrite: 0 },
    turns: 1, prompts: 1, polite: 0, pushback: 0, activity: [at],
  };
  const magpie: SessionRecord = {
    agent: "opencode", sessionKey: "magpie", source: "magpie", startedAt: at, endedAt: at,
    model: "deepseek-v4-flash-free", modelUsage: new Map([
      ["deepseek-v4-flash-free", { input: 500, output: 50, cacheRead: 0, cacheWrite: 0 }],
    ]),
    tokens: { input: 500, output: 50, cacheRead: 0, cacheWrite: 0 },
    turns: 1, prompts: 0, polite: 0, pushback: 0, activity: [at],
  };
  const magpie2 = { ...magpie, sessionKey: "magpie-2", tokens: { input: 400, output: 50, cacheRead: 0, cacheWrite: 0 },
    modelUsage: new Map([["deepseek-v4-flash-free", { input: 400, output: 50, cacheRead: 0, cacheWrite: 0 }]]) };
  const rollup: SessionRecord = {
    agent: "opencode", sessionKey: "rollup", source: "cc-switch", startedAt: at, endedAt: at,
    model: "deepseek-v4-flash-free", tokens: { input: 900, output: 100, cacheRead: 0, cacheWrite: 0 },
    turns: 2, prompts: 0, polite: 0, pushback: 0, activity: [at],
    usageEvents: [
      { at, model: "deepseek-v4-flash-free", tokens: { input: 900, output: 100, cacheRead: 0, cacheWrite: 0 }, rollup: true },
    ],
  };
  const kept = dedupeSessions([native, magpie, magpie2, rollup]);
  assert.equal(kept.length, 1);
  assert.equal(kept[0].tokens.input, 900);
});
