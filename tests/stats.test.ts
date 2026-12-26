import assert from "node:assert/strict";
import test from "node:test";
import { demoReport } from "../src/demo.js";
import { renderHtml } from "../src/html.js";
import { pickPersona } from "../src/persona.js";
import { assertReportPrivacy, looksSensitive } from "../src/privacy.js";
import { estimateCostUsd } from "../src/pricing.js";
import { buildReport } from "../src/stats.js";
import type { AdapterScan } from "../src/types.js";

test("night titles need repeat activity and quote the recorded time", () => {
  const report = demoReport();
  report.latestNight = { at: "2026-08-14T23:54:00", dateLabel: "08.14", timeLabel: "23:54", hour: 23 };
  report.hourly = Array(24).fill(0);
  report.hourly[23] = 1;
  assert.notEqual(pickPersona(report).id, "night-foreman");
  report.hourly[23] = 20;
  const persona = pickPersona(report);
  assert.equal(persona.id, "night-foreman");
  assert.match(persona.zhLine, /23:54。差 6 分钟就跨日/);
  report.hourly[10] = 100;
  assert.notEqual(pickPersona(report).id, "night-foreman");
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
  assert.equal(pickPersona(report).id, "occasional");
  report.totals.sessions = 40;
  assert.equal(pickPersona(report).id, "steady");
  report.tokenDataPartial = false;
  assert.equal(pickPersona(report).id, "cache-master");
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
  assert.equal(pickPersona(report).id, "occasional");
  report.topModels[0].tokens = 90;
  report.topModels[0].share = 0.09;
  report.unattributedTokens = 811;
  assert.equal(pickPersona(report).id, "model-wanderer");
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
  assert.equal(report.totals.estimatedCostUsd, 1240);
  assert.equal(report.favoriteAgent?.share, 0.68);
  assert.equal(report.persona.zh, "夜宵常客");
  assert.match(report.persona.zhLine, /41%.*08.14 03:47。这个点，烧烤摊都在收桌了/);
  assert.deepEqual(report.persona.also?.map((p) => p.zh), ["超长待机", "Token 大户"]);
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
  assert.equal(buildReport([scan], 2026).persona.id, "occasional");
  scan.sessions[0].turns = 160;
  scan.sessions[1].turns = 185;
  const persona = buildReport([scan], 2026).persona;
  assert.equal(persona.id, "vibe-native");
  assert.match(persona.zhLine, /100 条.*345 轮。君子动口，它动手/);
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
