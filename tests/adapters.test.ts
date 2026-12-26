import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import zlib from "node:zlib";
import { claudeCodeAdapter } from "../src/adapters/claude-code.js";
import { clineAdapter, rooAdapter } from "../src/adapters/cline-family.js";
import { codexAdapter } from "../src/adapters/codex.js";
import { copilotAdapter } from "../src/adapters/copilot.js";
import { cursorAdapter } from "../src/adapters/cursor.js";
import { geminiAdapter } from "../src/adapters/gemini.js";
import { scanAll } from "../src/adapters/index.js";
import { kimiAdapter } from "../src/adapters/kimi.js";
import { opencodeAdapter } from "../src/adapters/opencode.js";
import { qwenAdapter } from "../src/adapters/qwen.js";
import { assertReportPrivacy } from "../src/privacy.js";
import { buildReport } from "../src/stats.js";
import { AGENT_IDS } from "../src/types.js";
import { tokenTotal } from "../src/util/time.js";
import { makeSqlite, tempHome, write, writeJsonl } from "./helpers.js";

const YEAR = 2026;
const linux = { platform: "linux" as const, env: {} };

test("claude code dedupes repeated usage by message.id and keeps max output", () => {
  const home = tempHome();
  const file = path.join(home, ".claude", "projects", "demo", "sess.jsonl");
  writeJsonl(file, [
    {
      type: "user",
      timestamp: "2026-03-02T10:00:00.000Z",
      message: { role: "user", content: "请帮我看看，谢谢" },
    },
    {
      type: "assistant",
      timestamp: "2026-03-02T10:00:02.000Z",
      message: {
        id: "msg_1",
        model: "claude-opus-4-5",
        usage: { input_tokens: 10, output_tokens: 4, cache_read_input_tokens: 100, cache_creation_input_tokens: 20 },
      },
    },
    {
      type: "assistant",
      timestamp: "2026-03-02T10:00:03.000Z",
      message: {
        id: "msg_1",
        model: "claude-opus-4-5",
        usage: { input_tokens: 10, output_tokens: 40, cache_read_input_tokens: 100, cache_creation_input_tokens: 20 },
      },
    },
    { type: "assistant", timestamp: "2026-03-02T10:00:04.000Z", message: { id: "msg_1", usage: { input_tokens: 10, output_tokens: 40 } } },
    "this is not json",
  ]);
  write(file, fs.readFileSync(file, "utf8") + "{bad\n");
  const scan = claudeCodeAdapter.scan({ home, year: YEAR, ...linux });
  assert.equal(scan.sessions.length, 1);
  assert.equal(scan.sessions[0].tokens.input, 10);
  assert.equal(scan.sessions[0].tokens.output, 40);
  assert.equal(scan.sessions[0].tokens.cacheRead, 100);
  assert.equal(scan.sessions[0].polite >= 1, true);
});

test("codex sums last_token_usage and ignores cumulative totals", () => {
  const home = tempHome();
  const file = path.join(home, ".codex", "sessions", "2026", "04", "01", "rollout-a.jsonl");
  writeJsonl(file, [
    { timestamp: "2026-04-01T01:00:00.000Z", type: "turn_context", payload: { model: "gpt-5.4" } },
    {
      timestamp: "2026-04-01T01:00:01.000Z",
      type: "event_msg",
      payload: { type: "user_message", message: "这里报错了，重来" },
    },
    {
      timestamp: "2026-04-01T01:00:02.000Z",
      type: "event_msg",
      payload: {
        type: "token_count",
        info: {
          last_token_usage: { input_tokens: 100, cached_input_tokens: 40, output_tokens: 10, reasoning_output_tokens: 2, total_tokens: 110 },
          total_token_usage: { input_tokens: 100, cached_input_tokens: 40, output_tokens: 10, reasoning_output_tokens: 2, total_tokens: 110 },
        },
      },
    },
    {
      timestamp: "2026-04-01T01:00:03.000Z",
      type: "event_msg",
      payload: {
        type: "token_count",
        info: {
          last_token_usage: { input_tokens: 50, cached_input_tokens: 10, output_tokens: 5, reasoning_output_tokens: 0, total_tokens: 55 },
          total_token_usage: { input_tokens: 150, cached_input_tokens: 50, output_tokens: 15, reasoning_output_tokens: 2, total_tokens: 165 },
        },
      },
    },
  ]);
  const scan = codexAdapter.scan({ home, year: YEAR, ...linux });
  assert.equal(scan.sessions.length, 1);
  assert.equal(scan.sessions[0].tokens.input, 100);
  assert.equal(scan.sessions[0].tokens.cacheRead, 50);
  assert.equal(scan.sessions[0].tokens.output, 15);
  assert.equal(tokenTotal(scan.sessions[0].tokens), 165);
  assert.equal(scan.sessions[0].model, "gpt-5.4");
  assert.equal(scan.sessions[0].pushback >= 1, true);
});

test("codex reads archived zstd rollouts when runtime supports zstd", () => {
  const z = zlib as typeof zlib & { zstdCompressSync?: (buf: Buffer) => Buffer };
  if (typeof z.zstdCompressSync !== "function") return;
  const home = tempHome();
  const file = path.join(home, ".codex", "archived_sessions", "rollout-z.jsonl.zst");
  const line = JSON.stringify({
    timestamp: "2026-05-01T02:00:00.000Z",
    type: "event_msg",
    payload: {
      type: "token_count",
      info: { last_token_usage: { input_tokens: 8, cached_input_tokens: 0, output_tokens: 2, total_tokens: 10 } },
    },
  });
  write(file, z.zstdCompressSync(Buffer.from(line + "\n")));
  const scan = codexAdapter.scan({ home, year: YEAR, ...linux });
  assert.equal(scan.sessions[0].tokens.output, 2);
});

test("cursor opens sqlite read-only, never reads ItemTable, and counts sessions without tokens", () => {
  const home = tempHome();
  const dbPath = path.join(home, ".config", "Cursor", "User", "globalStorage", "state.vscdb");
  makeSqlite(dbPath, (db) => {
    db.exec("CREATE TABLE ItemTable (key TEXT UNIQUE, value BLOB)");
    db.exec("CREATE TABLE cursorDiskKV (key TEXT UNIQUE, value BLOB)");
    db.prepare("INSERT INTO ItemTable VALUES (?, ?)").run("cursorAuth/accessToken", "SECRET_TOKEN_SHOULD_NEVER_LEAK");
    db.prepare("INSERT INTO cursorDiskKV VALUES (?, ?)").run(
      "composerData:abc",
      JSON.stringify({
        composerId: "abc",
        createdAt: Date.parse("2026-06-01T03:47:00"),
        lastUpdatedAt: Date.parse("2026-06-01T04:10:00"),
        modelConfig: { modelName: "composer-1" },
        fullConversationHeadersOnly: [
          { bubbleId: "u1", type: 1 },
          { bubbleId: "a1", type: 2 },
        ],
      }),
    );
    db.prepare("INSERT INTO cursorDiskKV VALUES (?, ?)").run(
      "bubbleId:abc:u1",
      JSON.stringify({ type: 1, text: "please fix this error", tokenCount: { inputTokens: 0, outputTokens: 0 } }),
    );
    db.prepare("INSERT INTO cursorDiskKV VALUES (?, ?)").run(
      "bubbleId:abc:a1",
      JSON.stringify({ type: 2, text: "done", tokenCount: { inputTokens: 0, outputTokens: 0 } }),
    );
  });
  const scan = cursorAdapter.scan({ home, year: YEAR, platform: "linux", env: { XDG_CONFIG_HOME: path.join(home, ".config") } });
  assert.equal(scan.sessions.length, 1);
  assert.equal(scan.sessions[0].prompts, 1);
  assert.equal(tokenTotal(scan.sessions[0].tokens), 0);
  const report = buildReport([scan], YEAR);
  assert.equal(report.favoriteModel, "—");
  assert.deepEqual(report.topModels, []);
  assert.equal(report.agentShares[0].sessions, 1);
  assert.equal(report.tokenDataPartial, true);
  const blob = JSON.stringify(report);
  assert.equal(blob.includes("SECRET_TOKEN_SHOULD_NEVER_LEAK"), false);
  assert.equal(blob.includes("please fix this error"), false);
  assert.equal(assertReportPrivacy(report).length, 0);
});

test("independent OpenCode Claude calls still count alongside Claude Code", () => {
  const home = tempHome();
  const dbPath = path.join(home, ".local", "share", "opencode", "opencode.db");
  makeSqlite(dbPath, (db) => {
    db.exec("CREATE TABLE session (id TEXT, time_created INTEGER)");
    db.exec("CREATE TABLE message (id TEXT, session_id TEXT, time_created INTEGER, data TEXT)");
    db.prepare("INSERT INTO session VALUES (?, ?)").run("s1", Date.parse("2026-07-01T12:00:00Z"));
    db.prepare("INSERT INTO message VALUES (?, ?, ?, ?)").run(
      "m1",
      "s1",
      Date.parse("2026-07-01T12:00:00Z"),
      JSON.stringify({
        role: "assistant",
        modelID: "claude-opus-4-5",
        providerID: "anthropic",
        tokens: { input: 100, output: 20, reasoning: 0, cache: { read: 5, write: 1 } },
        time: { created: Date.parse("2026-07-01T12:00:00Z") },
      }),
    );
    db.prepare("INSERT INTO message VALUES (?, ?, ?, ?)").run(
      "m2",
      "s1",
      Date.parse("2026-07-01T12:01:00Z"),
      JSON.stringify({
        role: "assistant",
        modelID: "qwen2.5-coder",
        providerID: "ollama",
        tokens: { input: 30, output: 7, reasoning: 1, cache: { read: 0, write: 0 } },
        time: { created: Date.parse("2026-07-01T12:01:00Z") },
      }),
    );
  });
  writeJsonl(path.join(home, ".claude", "projects", "p", "a.jsonl"), [
    { type: "assistant", timestamp: "2026-07-03T10:00:00Z",
      message: { model: "claude-opus-4-5", usage: { input_tokens: 30 } } },
  ]);
  const kept = scanAll({ home, year: YEAR, ...linux }).find((scan) => scan.id === opencodeAdapter.id)!;
  assert.equal(kept.sessions[0].tokens.input, 130);
});

test("gemini reads jsonl tokens and user phrases", () => {
  const home = tempHome();
  const file = path.join(home, ".gemini", "tmp", "proj", "chats", "session-1.jsonl");
  writeJsonl(file, [
    { sessionId: "s", startTime: "2026-02-02T00:00:00.000Z" },
    { id: "u1", timestamp: "2026-02-02T00:00:01.000Z", type: "user", content: [{ text: "thanks, please continue" }] },
    {
      id: "g1",
      timestamp: "2026-02-02T00:00:02.000Z",
      type: "gemini",
      model: "gemini-2.5-pro",
      tokens: { input: 100, output: 10, cached: 40, thoughts: 3, tool: 2, total: 115 },
    },
  ]);
  const scan = geminiAdapter.scan({ home, year: YEAR, ...linux });
  assert.equal(scan.sessions.length, 1);
  assert.equal(scan.sessions[0].tokens.cacheRead, 40);
  assert.equal(scan.sessions[0].tokens.output, 13);
  assert.equal(scan.sessions[0].polite >= 1, true);
});

test("kimi sums turn-scoped usage.record rows", () => {
  const home = tempHome();
  const file = path.join(home, ".kimi-code", "sessions", "wd", "sess", "agents", "main", "wire.jsonl");
  writeJsonl(file, [
    { type: "usage.record", model: "kimi-code/kimi-for-coding", usageScope: "session", usage: { inputOther: 999, output: 999, inputCacheRead: 0, inputCacheCreation: 0 }, time: Date.parse("2026-08-01T00:00:00Z") },
    { type: "usage.record", model: "kimi-code/kimi-for-coding", usageScope: "turn", usage: { inputOther: 11, output: 4, inputCacheRead: 20, inputCacheCreation: 2 }, time: Date.parse("2026-08-01T00:00:01Z") },
  ]);
  const scan = kimiAdapter.scan({ home, year: YEAR, ...linux });
  assert.equal(scan.sessions[0].tokens.input, 11);
  assert.equal(scan.sessions[0].tokens.cacheRead, 20);
  assert.equal(scan.sessions[0].model, "kimi-for-coding");
});

test("qwen reads usageMetadata from project chats", () => {
  const home = tempHome();
  const file = path.join(home, ".qwen", "projects", "hash", "chats", "abcd.jsonl");
  writeJsonl(file, [
    { uuid: "1", type: "user", timestamp: "2026-09-01T08:00:00.000Z", message: { parts: [{ text: "谢谢" }] } },
    {
      uuid: "2",
      type: "assistant",
      timestamp: "2026-09-01T08:00:02.000Z",
      model: "qwen3-coder",
      usageMetadata: { promptTokenCount: 80, candidatesTokenCount: 9, thoughtsTokenCount: 1, cachedContentTokenCount: 30, totalTokenCount: 90 },
    },
  ]);
  const scan = qwenAdapter.scan({ home, year: YEAR, ...linux });
  assert.equal(scan.sessions[0].tokens.input, 50);
  assert.equal(scan.sessions[0].tokens.output, 10);
  assert.equal(scan.sessions[0].tokens.cacheRead, 30);
});

test("copilot prefers usage records over shutdown snapshots", () => {
  const home = tempHome();
  const file = path.join(home, ".copilot", "session-state", "sess1", "events.jsonl");
  writeJsonl(file, [
    {
      type: "session.usage_record",
      timestamp: "2026-10-01T00:00:00.000Z",
      data: {
        usage: { model: "gpt-5.4", inputTokens: 40, outputTokens: 6, cacheReadTokens: 10, cacheWriteTokens: 0 },
        accounting: { sourceSessionId: "sess1", sequence: 1 },
      },
    },
    {
      type: "session.shutdown",
      timestamp: "2026-10-01T00:10:00.000Z",
      data: { modelMetrics: { "gpt-5.4": { usage: { inputTokens: 400, outputTokens: 60, cacheReadTokens: 100, cacheWriteTokens: 0 } } } },
    },
  ]);
  const scan = copilotAdapter.scan({ home, year: YEAR, ...linux });
  assert.equal(scan.sessions[0].tokens.output, 6);
  assert.equal(scan.sessions[0].tokens.cacheRead, 10);
});

test("cline and roo parse api_req_started payloads", () => {
  const home = tempHome();
  const clineTask = path.join(home, ".config", "Code", "User", "globalStorage", "saoudrizwan.claude-dev", "tasks", "111");
  write(
    path.join(clineTask, "ui_messages.json"),
    JSON.stringify([
      { ts: Date.parse("2026-11-01T01:00:00Z"), say: "task", text: "please fix the bug" },
      {
        ts: Date.parse("2026-11-01T01:00:02Z"),
        say: "api_req_started",
        text: JSON.stringify({ tokensIn: 12, tokensOut: 5, cacheReads: 3, cacheWrites: 1, cost: 0.01 }),
        modelInfo: { modelId: "claude-sonnet-4-5" },
      },
    ]),
  );
  const rooTask = path.join(home, ".config", "Code", "User", "globalStorage", "rooveterinaryinc.roo-cline", "tasks", "222");
  write(
    path.join(rooTask, "ui_messages.json"),
    JSON.stringify([
      {
        ts: Date.parse("2026-11-02T01:00:02Z"),
        say: "api_req_started",
        text: JSON.stringify({ tokensIn: 20, tokensOut: 4, cacheReads: 6, cacheWrites: 2 }),
      },
    ]),
  );
  const env = { XDG_CONFIG_HOME: path.join(home, ".config") };
  const cline = clineAdapter.scan({ home, year: YEAR, platform: "linux", env });
  const roo = rooAdapter.scan({ home, year: YEAR, platform: "linux", env });
  assert.equal(cline.sessions[0].tokens.input, 12);
  assert.equal(cline.sessions[0].tokens.cacheRead, 3);
  assert.equal(roo.sessions[0].tokens.input, 12);
  assert.equal(roo.sessions[0].tokens.cacheRead, 6);
});

test("missing directories and corrupt files never throw", () => {
  const home = tempHome();
  write(path.join(home, ".claude", "projects", "x", "bad.jsonl"), "{nope\n");
  const scans = scanAll({ home, year: YEAR, platform: "linux", env: {} });
  assert.deepEqual(scans.map((scan) => scan.id), [...AGENT_IDS]);
  const report = buildReport(scans, YEAR);
  assert.deepEqual(report.agentsDetected, []);
  assert.equal(report.persona.id, "no-data");
  for (const scan of scans) assert.equal(Array.isArray(scan.sessions), true);
});
