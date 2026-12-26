import assert from "node:assert/strict";
import test from "node:test";
import { demoReport } from "../src/demo.js";
import { renderHtml } from "../src/html.js";
import { pickPersona } from "../src/persona.js";
import { assertReportPrivacy, looksSensitive } from "../src/privacy.js";
import { estimateCostUsd } from "../src/pricing.js";
import { buildReport } from "../src/stats.js";
import type { AdapterScan } from "../src/types.js";

test("persona picker returns the night foreman for late heavy usage", () => {
  const persona = pickPersona({
    tokens: 148_600_000,
    cacheHitRate: 0.4,
    lateNightShare: 0.45,
    latestHour: 3,
    agentCount: 2,
    modelCount: 2,
    topShare: 0.7,
    polite: 20,
    pushback: 10,
    longestMinutes: 40,
    streak: 4,
    sessions: 30,
  });
  assert.equal(persona.id, "night-foreman");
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
  assert.equal(report.politeCount, 3);
  assert.equal(assertReportPrivacy(report).length, 0);
});

test("demo report matches the reference receipt numbers and stays private", () => {
  const report = demoReport(2026);
  assert.equal(report.demo, true);
  assert.equal(report.totals.tokens, 148_600_000);
  assert.equal(report.totals.booksSanti, 185);
  assert.equal(report.totals.estimatedCostUsd, 1240);
  assert.equal(report.favoriteAgent?.share, 0.68);
  assert.equal(report.persona.zh, "凌晨三点的赛博包工头");
  const html = renderHtml(report);
  assert.equal(html.includes("148600000") || html.includes("148.6"), true);
  assert.equal(html.includes("https://github.com/velist/coding-wrapped"), true);
  assert.equal(html.includes("cdn."), false);
  assert.equal(looksSensitive("/home/ubuntu/secret"), true);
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
