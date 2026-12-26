import assert from "node:assert/strict";
import path from "node:path";
import test from "node:test";
import zlib from "node:zlib";
import { scanAll } from "../src/adapters/index.js";
import { renderHtml } from "../src/html.js";
import { buildReport } from "../src/stats.js";
import { makeSqlite, tempHome, write, writeJsonl } from "./helpers.js";

const at = Date.parse("2026-02-17T10:00:00Z");
const previous = Date.parse("2025-11-01T10:00:00Z");
const code = ".config/Code/User";

function review(home: string, env = {}) {
  const scans = scanAll({ home, year: 2026, platform: "linux", env });
  for (const scan of scans) {
    assert.deepEqual(scan.warnings.filter((w) => w !== "claude-coverage-partial"), [], scan.id);
  }
  return buildReport(scans, 2026);
}

test("model switches, placeholders and history-only prompts never invent token shares", () => {
  const home = tempHome();
  const usage = (id: string, model: string, input: number) => ({
    type: "assistant", timestamp: at, message: { id, model, usage: { input_tokens: input } },
  });
  writeJsonl(path.join(home, ".claude/projects/p/a.jsonl"), [
    { ...usage("old", "prior-year", 500), timestamp: previous },
    usage("a", "deepseek/deepseek-chat", 90),
    usage("a", "deepseek/deepseek-chat", 90),
    usage("b", "moonshotai/kimi-k2.5", 120),
    usage("c", "kimi-k2", 30),
    usage("d", "fake-model", 0),
    usage("e", "<synthetic>", 1000),
    usage("f", "unknown", 2),
    usage("g", "/Users/someone/private-model", 3),
    usage("h", "auto", 4),
    usage("i", "x<img src=x onerror=alert(1)>", 5),
  ]);
  writeJsonl(path.join(home, ".claude/history.jsonl"), [
    { timestamp: at, display: "phantom-model", sessionId: "b" },
    { timestamp: at + 100, display: "hello", sessionId: "b" },
  ]);
  const report = review(home);
  assert.equal(report.totals.sessions, 2);
  assert.equal(report.totals.prompts, 2);
  assert.equal(report.totals.tokens, 1254);
  assert.equal(report.unattributedTokens, 1014);
  assert.equal(report.tokenDataPartial, true);
  assert.equal(report.favoriteModel, "Kimi K2.5");
  assert.deepEqual(report.topModels.map((m) => [m.name, m.tokens]), [
    ["Kimi K2.5", 120], ["DeepSeek Chat", 90], ["Kimi K2", 30],
  ]);
  assert.equal(report.topModels[0].share, 120 / 1254);
  assert.doesNotMatch(renderHtml(report), /prior-year|fake-model|phantom-model|private-model|onerror=alert/);
});

test("Codex uses response models and does not reattribute a replay to the next selection", () => {
  const home = tempHome();
  const root = path.join(home, "custom");
  const count = (input: number, total: number) => ({
    timestamp: at, type: "event_msg", payload: { type: "token_count", info: {
      last_token_usage: { input_tokens: input }, total_token_usage: { total_tokens: total },
    } },
  });
  writeJsonl(path.join(root, "sessions/rollout-x.jsonl"), [
    { timestamp: previous, type: "event_msg", payload: { type: "user_message", message: "old" } },
    { timestamp: at, type: "response_item", payload: { role: "user", content: "hello" } },
    { timestamp: at, type: "event_msg", payload: { type: "user_message", message: "hello" } },
    { timestamp: at, type: "turn_context", payload: { model: "unconfirmed" } },
    { timestamp: at, type: "token_usage_record", payload: { response_id: "r1", model: "deepseek-v3", usage: { input_tokens: 60 } } },
    count(60, 60),
    { timestamp: at, type: "turn_context", payload: { model: "kimi-k2-thinking" } },
    count(60, 60), count(10, 70),
    { timestamp: at, type: "turn_context", payload: { model: "unused" } },
  ]);
  const report = review(home, { CODEX_HOME: root });
  assert.equal(report.totals.tokens, 70);
  assert.equal(report.totals.turns, 2);
  assert.equal(report.totals.prompts, 1);
  assert.deepEqual(report.topModels.map((m) => m.name), ["DeepSeek V3", "Kimi K2 Thinking"]);
});

test("Codex skips inherited responses and their token projections in forked sessions", () => {
  const home = tempHome();
  const usage = { input_tokens: 12, output_tokens: 8 };
  const response = { timestamp: at, type: "token_usage_record", payload: { response_id: "a", model: "kimi-k2", usage } };
  const projection = { timestamp: at, type: "event_msg", payload: { type: "token_count", info: {
    last_token_usage: usage, total_token_usage: usage,
  } } };
  writeJsonl(path.join(home, ".codex/sessions/rollout-a.jsonl"), [response, projection]);
  writeJsonl(path.join(home, ".codex/sessions/rollout-b.jsonl"), [
    { type: "turn_context", timestamp: at, payload: { model: "unused" } },
    response, projection, projection,
    { ...response, payload: { ...response.payload, response_id: "b", model: "deepseek-v3" } },
  ]);
  const report = review(home);
  assert.equal(report.totals.tokens, 40);
  assert.equal(report.totals.turns, 2);
  assert.deepEqual(report.topModels.map((m) => m.name), ["Kimi K2", "DeepSeek V3"]);
});

test("old Kimi wire envelopes and newer request/step records keep first-half usage", () => {
  const home = tempHome();
  const status = { timestamp: at / 1000, message: { type: "StatusUpdate", payload: {
    token_usage: { input_other: 20, output: 10, input_cache_read: 60, input_cache_creation: 3 },
    message_id: "m1",
  } } };
  writeJsonl(path.join(home, ".kimi/sessions/p/a/wire.jsonl"), [
    { timestamp: at / 1000, message: { type: "TurnBegin", payload: { user_input: "谢谢" } } },
    status, status,
  ]);
  const usage = { inputOther: 10, output: 7 };
  writeJsonl(path.join(home, ".kimi-code/sessions/p/b/agents/main/wire.jsonl"), [
    { time: at, type: "llm.request", model: "kimi-k2.5" },
    { time: at, type: "context.append_loop_event", event: { type: "step.end", messageId: "x", usage } },
    { time: at, type: "llm.request", model: "deepseek-v3" },
    { time: at, type: "usage.record", usage, model: "deepseek-v3", usageScope: "turn" },
    { time: at, type: "context.append_loop_event", event: { type: "step.end", messageId: "y", usage } },
  ]);
  const report = review(home);
  assert.equal(report.totals.sessions, 2);
  assert.equal(report.totals.tokens, 127);
  assert.equal(report.totals.prompts, 1);
  assert.equal(report.politeCount, 1);
  assert.equal(report.unattributedTokens, 93);
  assert.equal(report.topModels.length, 2);
  assert.equal(report.coverageStart, "2026-02-17");
});

test("OpenCode merges v1, v2 and legacy storage by message id. Kilo uses a separate DB", () => {
  const home = tempHome();
  const root = path.join(home, "data");
  const legacy = { role: "assistant", sessionID: "s", id: "b", time: { created: at }, modelID: "kimi-k2", tokens: { input: 12 } };
  for (const name of ["opencode", "kilo"]) {
    makeSqlite(path.join(root, name, name + ".db"), (db) => {
      db.exec("CREATE TABLE session_message (id TEXT, session_id TEXT, time_created INTEGER, type TEXT, data TEXT)");
      db.exec("CREATE TABLE message (id TEXT, session_id TEXT, time_created INTEGER, data TEXT)");
      const modern = { model: { id: "deepseek-v3" }, tokens: { input: 30, output: 5 } };
      db.prepare("INSERT INTO session_message VALUES (?,?,?,?,?)").run("a", "s", at, "assistant", JSON.stringify(modern));
      const insert = db.prepare("INSERT INTO message VALUES (?,?,?,?)");
      insert.run("a", "s", at, JSON.stringify({ ...legacy, modelID: "stale" }));
      insert.run("b", "s", at, JSON.stringify(legacy));
    });
  }
  write(path.join(root, "opencode/storage/message/s/b.json"), JSON.stringify(legacy));
  write(path.join(root, "opencode/storage/message/s/c.json"), JSON.stringify({ ...legacy, id: "c" }));
  const report = review(home, { XDG_DATA_HOME: root });
  assert.equal(report.totals.sessions, 2);
  assert.deepEqual(report.agentShares.map((a) => [a.id, a.tokens]), [["opencode", 59], ["kilo", 47]]);
  assert.deepEqual(report.topModels.map((m) => m.tokens), [70, 36]);
  assert.deepEqual(report.topModels[0].agents, ["OpenCode", "Kilo Code"]);
});

test("Kimi desktop coalesces a projected step and subsequent usage record, skipping a copied wire", () => {
  const home = tempHome();
  const dir = ".config/kimi-desktop/daimon-share/daimon/runtime/kimi-code/home";
  const wire = "sessions/p/id/agents/main/wire.jsonl";
  const usage = { inputOther: 30, output: 10 };
  const rows = [
    { time: at, type: "context.append_loop_event", event: { type: "step.end", usage } },
    { time: at, type: "usage.record", usageScope: "turn", model: "kimi-k2.5", usage },
  ];
  writeJsonl(path.join(home, dir, wire), rows);
  assert.equal(review(home).totals.tokens, 40);
  writeJsonl(path.join(home, ".kimi-code", wire), rows);
  const report = review(home);
  assert.equal(report.totals.tokens, 40);
  assert.equal(report.totals.sessions, 1);
  assert.equal(report.favoriteModel, "Kimi K2.5");
});

test("Kimi matches usage to the current agent and keeps a more specific model on the same step", () => {
  const home = tempHome();
  const dir = path.join(home, ".kimi-code/sessions/p/s/agents");
  const usage = { inputOther: 10, output: 5 };
  const child = { time: at, agentId: "child", type: "usage.record", model: "kimi-k2", usage };
  writeJsonl(path.join(dir, "main/wire.jsonl"), [
    { time: at, type: "llm.request", model: "unused" },
    child,
    { time: at, type: "usage.record", model: "agent-loop", usage },
    { time: at, type: "agent.message.appended", message: {
      message: { role: "assistant" }, meta: { messageId: "a", model: { model: "deepseek-chat" }, usage },
    } },
    { time: at, type: "context.append_loop_event", event: { type: "step.end", messageId: "a", usage } },
    { time: at, type: "context.append_loop_event", event: { type: "step.end", messageId: "b", usage } },
  ]);
  writeJsonl(path.join(dir, "child/wire.jsonl"), [child]);
  const report = review(home);
  assert.equal(report.totals.tokens, 45);
  assert.equal(report.totals.turns, 3);
  assert.equal(report.unattributedTokens, 15);
  assert.deepEqual(report.topModels.map((m) => m.name).sort(), ["DeepSeek Chat", "Kimi K2"]);
});

test("an unreadable Cursor IDE database does not hide usable CLI conversations", () => {
  const home = tempHome();
  write(path.join(home, ".config/Cursor/User/globalStorage/state.vscdb"), "not sqlite");
  makeSqlite(path.join(home, ".cursor/chats/w/cli/store.db"), (db) => {
    db.exec("CREATE TABLE meta (key TEXT, value TEXT)");
    db.exec("CREATE TABLE blobs (id TEXT, data BLOB)");
    const meta = { agentId: "cli", createdAt: at, lastUsedModel: "unused" };
    db.prepare("INSERT INTO meta VALUES ('0', ?)").run(Buffer.from(JSON.stringify(meta)).toString("hex"));
    db.prepare("INSERT INTO blobs VALUES ('a', ?)").run(Buffer.from(JSON.stringify({ role: "user", content: "hi" })));
  });
  const scans = scanAll({ home, year: 2026, platform: "linux", env: {} });
  const report = buildReport(scans, 2026);
  assert.equal(report.totals.sessions, 1);
  assert.equal(report.totals.prompts, 1);
  assert.equal(report.favoriteAgent?.id, "cursor");
  assert.equal(report.favoriteModel, "—");
  assert.equal(report.tokenDataPartial, true);
});

test("model usage below the old top-five cutoff remains visible, including exact variants", () => {
  const home = tempHome();
  const models = ["glm-5", "gpt-5.4", "gpt-5.4-mini", "gemini-3-pro", "gemini-3-flash", "kimi-k2.5", "deepseek-v3"];
  writeJsonl(path.join(home, ".claude/projects/p/mixed.jsonl"), models.map((model, index) => ({
    type: "assistant", timestamp: at,
    message: { id: String(index), model, usage: { input_tokens: 10 - index } },
  })));
  const report = review(home);
  assert.equal(report.topModels.length, models.length);
  assert.equal(report.topModels.at(-1)?.name, "DeepSeek V3");
  assert.equal(report.unattributedTokens, 0);
  assert.equal(report.totals.sessions, 1);
});

test("Gemini late usage, Antigravity planner output, Qoder and Tencent clients keep distinct identities", () => {
  const home = tempHome();
  const msg = { timestamp: at, type: "gemini", id: "g", model: "gemini-3-flash" };
  writeJsonl(path.join(home, ".gemini/tmp/d/chats/session-x.jsonl"), [
    msg, { ...msg, tokens: { input: 10, output: 8 } }, { ...msg, tokens: { input: 10, output: 8 } },
  ]);
  writeJsonl(path.join(home, ".gemini/antigravity/brain/a/.system_generated/logs/transcript_full.jsonl"), [
    { created_at: at, type: "PLANNER_RESPONSE", status: "DONE", step_index: 1, model: "gemini-3-pro", input_tokens: 22 },
  ]);
  writeJsonl(path.join(home, ".qoder-cn/projects/hash/q.jsonl"), [
    { type: "assistant", timestamp: at, message: { model: "glm-5", usage: { input_tokens: 30 } } },
  ]);
  const call = { timestamp: at, type: "function_call", id: "x", providerData: {
    messageId: "r", stepSeq: 0, model: "deepseek-chat",
    rawUsage: { prompt_tokens: 100, prompt_cache_hit_tokens: 70, completion_tokens: 2 },
  } };
  for (const name of [".codebuddy", ".workbuddy"]) {
    writeJsonl(path.join(home, name, "projects/hash/s.jsonl"), [call, call]);
  }
  const report = review(home);
  assert.deepEqual(report.agentShares.map((a) => [a.id, a.tokens]), [
    ["codebuddy", 102], ["workbuddy", 102], ["qoder", 30], ["antigravity", 22], ["gemini", 18],
  ]);
  assert.equal(report.topModels.length, 4);
  assert.equal(report.totals.cacheRead, 140);
});

test("DeepSeek Harness prefers the newest generation, including multiple zstd frames", () => {
  const home = tempHome();
  const base = path.join(home, ".dsh/sessions/project/s");
  const request = { type: "assistant/message", time: at, data: {
    message: { id: "a", source: { kind: "model", model: "deepseek-flash" } },
    usage: { inputTokens: 8, outputTokens: 2, cacheReadTokens: 60, reasoningTokens: 1 },
  } };
  const compact = { type: "compaction/summary", time: at, data: {
    model: "deepseek-pro", usage: { inputTokens: 5, outputTokens: 2 },
  } };
  writeJsonl(path.join(base, "session.jsonl"), [request]);
  const rows = [request, request, compact];
  if (typeof zlib.zstdCompressSync === "function") {
    const frames = rows.map((event) => zlib.zstdCompressSync(Buffer.from(JSON.stringify(event) + "\n")));
    write(path.join(base, "session.v4.jsonl.zstd"), Buffer.concat(frames));
  } else {
    writeJsonl(path.join(base, "session.v4.jsonl"), rows);
  }
  const report = review(home);
  assert.equal(report.totals.sessions, 1);
  assert.equal(report.totals.tokens, 77);
  assert.equal(report.favoriteModel, "DeepSeek Flash");
});

test("DeepSeek request settings alone cannot name an unidentified response", () => {
  const home = tempHome();
  writeJsonl(path.join(home, ".dsh/sessions/p/s/session.jsonl"), [
    { type: "request/header", time: at, data: { header: { config: { model: "unused" } } } },
    { type: "assistant/message", time: at, data: { message: { id: "x" }, usage: { inputTokens: 21 } } },
  ]);
  const report = review(home);
  assert.equal(report.unattributedTokens, 21);
  assert.deepEqual(report.topModels, []);
});

test("OpenClaw migrated sessions and Hermes profile rollups never double count the original total", () => {
  const home = tempHome();
  const oc = path.join(home, ".openclaw/agents/main");
  const msg = { type: "message", id: "m1", timestamp: at, message: {
    role: "assistant", model: "kimi-k2", usage: { input: 2, output: 4, cacheRead: 8, cacheWrite: 1 },
  } };
  writeJsonl(path.join(oc, "sessions/active.jsonl"), [msg, msg]);
  writeJsonl(path.join(oc, "sessions/moved.jsonl"), [msg]);
  writeJsonl(path.join(home, ".pi/agent/sessions/work/s.jsonl"), [msg]);
  makeSqlite(path.join(oc, "agent/openclaw-agent.sqlite"), (db) => {
    db.exec("CREATE TABLE session_usage_sources (source_id INTEGER, session_id TEXT)");
    db.exec("CREATE TABLE session_usage_models (source_id INTEGER, quarter_time INTEGER, model TEXT, calls INTEGER, input REAL, output REAL, cache_read REAL, cache_write REAL)");
    db.exec("INSERT INTO session_usage_sources VALUES (1, 'moved')");
    db.prepare("INSERT INTO session_usage_models VALUES (1, ?, 'kimi-k2', 1, 2, 4, 8, 1)").run(at);
  });
  makeSqlite(path.join(home, ".hermes/profiles/x/state.db"), (db) => {
    db.exec("CREATE TABLE sessions (id TEXT, started_at REAL, model TEXT, input_tokens INTEGER, output_tokens INTEGER)");
    db.exec("CREATE TABLE session_model_usage (session_id TEXT, model TEXT, input_tokens INTEGER, output_tokens INTEGER)");
    db.prepare("INSERT INTO sessions VALUES ('x', ?, 'unused', 70, 10)").run(at / 1000);
    db.exec("INSERT INTO session_model_usage VALUES ('x', 'deepseek-v3', 50, 5), ('x', 'kimi-k2', 20, 5)");
  });
  const report = review(home);
  assert.deepEqual(report.agentShares.map((a) => [a.id, a.tokens]), [["hermes", 80], ["openclaw", 30], ["pi", 15]]);
  assert.equal(report.totals.sessions, 4);
  assert.deepEqual(report.topModels.map((m) => m.tokens), [70, 55]);
});

test("VS Code Copilot replays patches and prefers per-model totals over the last call", () => {
  const home = tempHome();
  const dir = path.join(home, code, "workspaceStorage/w/chatSessions");
  writeJsonl(path.join(dir, "a.jsonl"), [
    { kind: 0, v: { sessionId: "a", requests: [] } },
    { kind: 2, k: ["requests"], v: [{ timestamp: at, message: { text: "please" }, modelId: "copilot/auto" }] },
    { kind: 1, k: ["requests", 0, "promptTokens"], v: 100 },
    { kind: 1, k: ["requests", 0, "modelTotals"], v: [
      { model: "kimi-k2", inputTokens: 20, cachedTokens: 10, outputTokens: 5 },
      { model: "deepseek-chat", inputTokens: 40, outputTokens: 2 },
    ] },
  ]);
  write(path.join(dir, "a.json"), JSON.stringify({ sessionId: "a", requests: [{ timestamp: at, promptTokens: 999 }] }));
  const report = review(home);
  assert.equal(report.totals.sessions, 1);
  assert.equal(report.totals.prompts, 1);
  assert.equal(report.totals.tokens, 67);
  assert.equal(report.totals.cacheRead, 10);
  assert.equal(report.topModels.length, 2);
});

test("Cursor, Cline and Copilot never derive models from config, prompts or another session", () => {
  const home = tempHome();
  const dir = path.join(home, code, "globalStorage/saoudrizwan.claude-dev/tasks/x");
  write(path.join(dir, "api_conversation_history.json"), JSON.stringify(["<model>not-used</model>"]));
  write(path.join(dir, "ui_messages.json"), JSON.stringify([
    { say: "api_req_started", ts: at, text: JSON.stringify({ tokensIn: 5 }) },
  ]));
  makeSqlite(path.join(home, ".config/Cursor/User/globalStorage/state.vscdb"), (db) => {
    db.exec("CREATE TABLE cursorDiskKV (key TEXT UNIQUE, value BLOB)");
    const insert = db.prepare("INSERT INTO cursorDiskKV VALUES (?,?)");
    insert.run("composerData:c", JSON.stringify({ createdAt: at, modelConfig: { modelName: "not-used" } }));
    insert.run("bubbleId:c:1", JSON.stringify({ type: 2, modelInfo: { modelName: "kimi-k2" }, tokenCount: { inputTokens: 30 } }));
    insert.run("bubbleId:c:2", JSON.stringify({ type: 2, createdAt: previous, model: "not-used", tokenCount: { inputTokens: 99 } }));
  });
  writeJsonl(path.join(home, ".copilot/session-state/c/events.jsonl"), [
    { type: "session.usage_record", timestamp: at, data: { usage: { model: "glm-5", inputTokens: 5 } } },
  ]);
  writeJsonl(path.join(home, ".copilot/otel/t.jsonl"), ["c", "another"].map((sessionId) => ({
    timeUnixNano: String(at * 1e6), attributes: { "session.id": sessionId, "gen_ai.usage.input_tokens": 7, "gen_ai.response.model": "deepseek-v3" },
  })));
  const report = review(home);
  assert.equal(report.totals.tokens, 47);
  assert.equal(report.unattributedTokens, 5);
  assert.equal(report.totals.sessions, 4);
  assert.doesNotMatch(JSON.stringify(report), /not-used/);
});
