import assert from "node:assert/strict";
import path from "node:path";
import { gzipSync } from "node:zlib";
import test from "node:test";
import { scanAll } from "../src/adapters/index.js";
import { buildReport, dedupeSessions } from "../src/stats.js";
import type { AdapterScan, SessionRecord } from "../src/types.js";
import { makeSqlite, tempHome, write, writeJsonl } from "./helpers.js";

const YEAR = 2026;

function scanFor(scans: AdapterScan[], id: string) {
  return scans.find((scan) => scan.id === id)!;
}

test("Magpie usage.jsonl keeps served model, cache fields, and native session id", () => {
  const home = tempHome();
  const file = path.join(home, "magpie", "usage.jsonl");
  writeJsonl(file, [
    {
      t: "2026-08-01T10:00:00Z", agent: "codex", provider: "relay",
      model: "requested-alias", served: "qwen4-max", req: "relay/requested-alias",
      in: 100, out: 20, cache_read: 40, cache_write: 3,
      session: "native-session", response_id: "response-1", status: 200,
    },
    {
      t: "2026-08-01T10:00:01Z", agent: "codex", provider: "relay",
      model: "requested-alias", served: "qwen4-max", in: 100, out: 20,
      cache_read: 40, cache_write: 3, session: "native-session", response_id: "response-1", status: 200,
    },
    {
      t: "2026-08-01T11:00:00Z", agent: "claude-code", provider: "relay",
      model: "claude-sonnet-4-5", in: 8, out: 2, session: "claude-session", rid: "r2", status: 200,
    },
    { t: "2026-08-01T12:00:00Z", agent: "magpie", model: "probe", status: 401 },
  ]);

  const scans = scanAll({
    home,
    year: YEAR,
    platform: "linux",
    env: { MAGPIE_USAGE_FILE: file },
    source: "magpie",
  });
  const codex = scanFor(scans, "codex");
  assert.equal(codex.sessions.length, 1);
  assert.equal(codex.sessions[0].sessionKey, "native-session");
  assert.equal(codex.sessions[0].model, "qwen4-max");
  assert.deepEqual(codex.sessions[0].tokens, { input: 100, output: 20, cacheRead: 40, cacheWrite: 3 });
  assert.equal(codex.sessions[0].turns, 1);
  assert.deepEqual(codex.sessions[0].requestIds, ["response-1"]);
  assert.equal(scanFor(scans, "claude-code").sessions[0].model, "claude-sonnet-4-5");
});

test("Magpie reads rotated plain and gzip archives once, including cache metadata", () => {
  const home = tempHome();
  const root = path.join(home, ".config", "magpie");
  const archive = path.join(root, "usage-archive");
  const archivedRows = [
    {
      t: "2026-01-05T10:00:00Z", agent: "codex", served: "gpt-5.4", in: 100, out: 10,
      cache_write: 4, cache_write_1h: 2, session: "old-1", response_id: "old-1-r1", status: 200,
    },
  ];
  writeJsonl(path.join(root, "usage.jsonl"), [{
    t: "2026-08-02T10:00:00Z", agent: "codex", served: "gpt-5.4", in: 30, out: 5,
    cache_read: 10, session: "live", response_id: "live-r1", status: 200,
  }]);
  writeJsonl(path.join(archive, "usage-000001.jsonl"), archivedRows);
  write(path.join(archive, "usage-000001.jsonl.gz"), gzipSync(Buffer.from(archivedRows.map((row) => JSON.stringify(row)).join("\n") + "\n")));
  writeJsonl(path.join(archive, "usage-000002.jsonl"), [{
    t: "2026-03-03T10:00:00Z", agent: "codex", served: "gpt-5.4", in: 200, out: 20,
    cache_read: 50, cache_unknown: true, session: "old-2", response_id: "old-2-r1", status: 200,
  }]);

  const scans = scanAll({
    home, year: YEAR, platform: "linux", env: { MAGPIE_USAGE_FILE: path.join(root, "usage.jsonl") }, source: "magpie",
  });
  const codex = scanFor(scans, "codex");
  assert.equal(codex.sessions.length, 3);
  assert.equal(codex.sessions.reduce((sum, session) => sum + session.tokens.input, 0), 330);
  assert.equal(codex.sessions.reduce((sum, session) => sum + (session.tokens.cacheWrite1h ?? 0), 0), 2);
  assert.equal(codex.sessions.find((session) => session.sessionKey === "old-2")?.cacheUnknownTokens, 250);
  const report = buildReport(scans, YEAR);
  assert.equal(report.totals.tokens, 429);
  assert.equal(report.totals.cacheUnknownTokens, 250);
  assert.equal(report.totals.cacheHitRate, 60 / 144);
});

test("CC Switch normalizes token semantics and maps app_type to Agent", () => {
  const home = tempHome();
  const file = path.join(home, ".cc-switch", "cc-switch.db");
  makeSqlite(file, (db) => {
    db.exec(`CREATE TABLE proxy_request_logs (
      request_id TEXT PRIMARY KEY, app_type TEXT NOT NULL, model TEXT NOT NULL,
      input_tokens INTEGER NOT NULL, output_tokens INTEGER NOT NULL,
      cache_read_tokens INTEGER NOT NULL, cache_creation_tokens INTEGER NOT NULL,
      input_token_semantics INTEGER NOT NULL, status_code INTEGER NOT NULL,
      session_id TEXT, created_at INTEGER NOT NULL, data_source TEXT
    )`);
    db.prepare("INSERT INTO proxy_request_logs VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)").run(
      "codex:1", "codex", "gpt-6.3-astra", 100, 10, 40, 5, 1, 200, "s-codex", 1796169600, "codex_session",
    );
    db.prepare("INSERT INTO proxy_request_logs VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)").run(
      "proxy:codex-1", "codex", "gpt-6.3-astra", 100, 10, 40, 5, 1, 200, "s-codex", 1796169600, "proxy",
    );
    db.prepare("INSERT INTO proxy_request_logs VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)").run(
      "agy:1", "agy", "gemini-4-carbon", 70, 8, 20, 0, 2, 200, "s-agy", 1796173200, "agy_session",
    );
    db.prepare("INSERT INTO proxy_request_logs VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)").run(
      "dsh:1", "dsh", "deepseek-v4.1-flash-1017", 90, 7, 30, 4, 0, 200, "s-dsh", 1796176800, "dsh_session",
    );
    db.prepare("INSERT INTO proxy_request_logs VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)").run(
      "grok:1", "grokbuild", "grok-4.5", 50, 5, 12, 0, 0, 200, "s-grok", 1796180400, "session_log",
    );
    db.prepare("INSERT INTO proxy_request_logs VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)").run(
      "bad:1", "unknown-app", "mystery", 999, 999, 0, 0, 0, 200, "s-bad", 1796176800, "proxy",
    );
  });

  const scans = scanAll({ home, year: YEAR, platform: "linux", env: {}, source: "cc-switch" });
  const codex = scanFor(scans, "codex").sessions[0];
  assert.deepEqual(codex.tokens, { input: 55, output: 10, cacheRead: 40, cacheWrite: 5 });
  assert.equal(codex.model, "gpt-6.3-astra");
  assert.deepEqual(codex.requestIds, ["proxy:codex-1"]);
  assert.deepEqual(scanFor(scans, "antigravity").sessions[0].tokens, {
    input: 70, output: 8, cacheRead: 20, cacheWrite: 0,
  });
  assert.equal(scanFor(scans, "deepseek").sessions[0].tokens.input, 90);
  assert.equal(scanFor(scans, "grok-build").sessions[0].model, "grok-4.5");
  assert.equal(scans.some((scan) => (scan.id as string) === "unknown-app"), false);
});

test("CC Switch preserves non-inclusive input, handles short cache totals, and reads daily rollups", () => {
  const home = tempHome();
  const file = path.join(home, ".cc-switch", "cc-switch.db");
  makeSqlite(file, (db) => {
    db.exec(`CREATE TABLE proxy_request_logs (
      request_id TEXT PRIMARY KEY, app_type TEXT NOT NULL, model TEXT NOT NULL,
      request_model TEXT, input_tokens INTEGER NOT NULL, output_tokens INTEGER NOT NULL,
      cache_read_tokens INTEGER NOT NULL, cache_creation_tokens INTEGER NOT NULL,
      input_token_semantics INTEGER NOT NULL, status_code INTEGER NOT NULL,
      session_id TEXT, created_at INTEGER NOT NULL, data_source TEXT
    );
    CREATE TABLE usage_daily_rollups (
      date TEXT NOT NULL, app_type TEXT NOT NULL, provider_id TEXT NOT NULL, model TEXT NOT NULL,
      request_model TEXT, pricing_model TEXT, request_count INTEGER NOT NULL, success_count INTEGER NOT NULL,
      input_tokens INTEGER NOT NULL, output_tokens INTEGER NOT NULL, cache_read_tokens INTEGER NOT NULL,
      cache_creation_tokens INTEGER NOT NULL, input_token_semantics INTEGER NOT NULL
    )`);
    const add = db.prepare("INSERT INTO proxy_request_logs VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)");
    add.run("claude:sem-1", "claude", "claude-sonnet-4-5", "", 100, 10, 40, 5, 1, 200, "claude-s", 1796169600, "proxy");
    add.run("codex:short", "codex", "gpt-5.4", "", 10, 2, 20, 5, 1, 200, "codex-short", 1796173200, "proxy");
    add.run("codex:fresh", "codex", "gpt-5.4", "", 70, 3, 20, 0, 2, 200, "codex-fresh", 1796176800, "proxy");
    db.prepare("INSERT INTO usage_daily_rollups VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)").run(
      "2026-02-01", "codex", "provider", "gpt-5.4", "", "", 3, 3, 100, 10, 30, 0, 1,
    );
  });

  const scans = scanAll({ home, year: YEAR, platform: "linux", env: {}, source: "cc-switch" });
  const claude = scanFor(scans, "claude-code");
  const codex = scanFor(scans, "codex");
  assert.deepEqual(claude.sessions[0].tokens, { input: 100, output: 10, cacheRead: 40, cacheWrite: 5 });
  assert.equal(codex.sessions.length, 3);
  assert.deepEqual(codex.sessions.map((session) => session.tokens.input).sort((a, b) => a - b), [10, 70, 70]);
  assert.equal(codex.sessions.reduce((sum, session) => sum + tokenTotalForTest(session.tokens), 0), 240);
});

test("auto mode removes Magpie and CC Switch copies by prompt, output, and time", () => {
  const home = tempHome();
  const magpieFile = path.join(home, "magpie", "usage.jsonl");
  const ccFile = path.join(home, ".cc-switch", "cc-switch.db");
  const at = "2026-06-11T12:00:00Z";
  writeJsonl(magpieFile, [{
    t: at, agent: "codex", served: "gpt-5.4", in: 100, out: 20, cache_read: 40, cache_write: 5,
    session: "magpie-session", response_id: "magpie-request", status: 200,
  }]);
  makeSqlite(ccFile, (db) => {
    db.exec(`CREATE TABLE proxy_request_logs (
      request_id TEXT PRIMARY KEY, app_type TEXT, model TEXT, request_model TEXT,
      input_tokens INTEGER, output_tokens INTEGER, cache_read_tokens INTEGER, cache_creation_tokens INTEGER,
      input_token_semantics INTEGER, status_code INTEGER, session_id TEXT, created_at INTEGER, data_source TEXT
    );
    CREATE TABLE usage_daily_rollups (
      date TEXT, app_type TEXT, provider_id TEXT, model TEXT, request_model TEXT, pricing_model TEXT,
      request_count INTEGER, success_count INTEGER, input_tokens INTEGER, output_tokens INTEGER,
      cache_read_tokens INTEGER, cache_creation_tokens INTEGER, input_token_semantics INTEGER
    )`);
    db.prepare("INSERT INTO proxy_request_logs VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)").run(
      "cc-request", "codex", "gpt-5.4", "", 145, 20, 40, 5, 1, 200, "cc-session", 1781179200, "proxy",
    );
    db.prepare("INSERT INTO usage_daily_rollups VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)").run(
      "2026-06-11", "codex", "provider", "gpt-5.4", "", "", 2, 2, 200, 40, 80, 10, 1,
    );
  });
  const scans = scanAll({
    home,
    year: YEAR,
    platform: "linux",
    env: { MAGPIE_USAGE_FILE: magpieFile, CC_SWITCH_DB: ccFile },
    source: "auto",
  });
  const report = buildReport(scans, YEAR);
  assert.equal(report.totals.tokens, 165);
  assert.equal(report.totals.sessions, 1);
  assert.equal(report.favoriteModel, "GPT-5.4");
});

function tokenTotalForTest(tokens: SessionRecord["tokens"]): number {
  return tokens.input + tokens.output + tokens.cacheRead + tokens.cacheWrite;
}

function session(source: SessionRecord["source"], key: string, tokens: number, prompts = 0): SessionRecord {
  return {
    agent: "codex", sessionKey: key, source,
    startedAt: Date.parse("2026-08-01T00:00:00Z"), endedAt: Date.parse("2026-08-01T00:01:00Z"),
    model: "gpt-6.3-astra", tokens: { input: tokens, output: 0, cacheRead: 0, cacheWrite: 0 },
    turns: tokens ? 1 : 0, prompts, polite: 0, pushback: 0, activity: [],
  };
}

test("cross-source dedup keeps native transcripts and fills tokenless sessions", () => {
  const native = session("native", "same", 10, 1);
  const ccSwitch = session("cc-switch", "same", 999);
  const magpie = { ...session("magpie", "other", 20), model: "different-model" };
  const nativeTokenless = session("native", "tokenless", 0, 2);
  const externalFill = session("cc-switch", "tokenless", 30);
  const sameSourceA = session("native", "subagent-root", 4);
  const sameSourceB = session("native", "subagent-root", 6);
  const all = [native, ccSwitch, magpie, nativeTokenless, externalFill, sameSourceA, sameSourceB];

  const kept = dedupeSessions(all);
  assert.equal(kept.filter((item) => item.sessionKey === "same").length, 1);
  assert.equal(kept.find((item) => item.sessionKey === "same")?.tokens.input, 10);
  assert.equal(kept.find((item) => item.sessionKey === "other")?.tokens.input, 20);
  assert.equal(kept.find((item) => item.sessionKey === "tokenless")?.tokens.input, 30);
  assert.equal(kept.filter((item) => item.sessionKey === "subagent-root").length, 2);
  assert.equal(buildReport([
    { id: "codex", label: "Codex CLI", detected: true, sessions: all, warnings: [], coverageStart: null, coverageEnd: null },
  ], YEAR).totals.tokens, 70);
});
