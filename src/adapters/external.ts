import fs from "node:fs";
import path from "node:path";
import type { AdapterScan, AgentId, ScanOptions, SessionRecord, TokenBucket } from "../types.js";
import { AGENT_IDS } from "../types.js";
import { isFile } from "../util/fs.js";
import { asRecord, num, parseJsonlText } from "../util/jsonl.js";
import { inYear, parseTime, tokenTotal } from "../util/time.js";
import { scanDatabase, tableExists, type ReadonlyDb } from "../util/sqlite.js";
import { addUsage, blankScan, finishScan, makeSession, touch } from "./common.js";

const CACHE_INCLUSIVE_CC_SWITCH_APPS = new Set(["codex", "gemini", "agy", "grokbuild"]);
const CC_SWITCH_SESSION_SOURCES = new Set(["session_log", "codex_session", "gemini_session", "opencode_session"]);
const SESSION_PROXY_DEDUP_WINDOW_SECONDS = 10 * 60;

const AGENT_ALIASES: Record<string, AgentId> = {
  "claude": "claude-code",
  "claude-code": "claude-code",
  claudecode: "claude-code",
  "claude-desktop": "claude-code",
  codex: "codex",
  cursor: "cursor",
  opencode: "opencode",
  gemini: "gemini",
  "gemini-cli": "gemini",
  grokbuild: "grok-build",
  "grok-build": "grok-build",
  kimi: "kimi",
  "kimi-code": "kimi",
  qwen: "qwen",
  "qwen-code": "qwen",
  copilot: "copilot",
  "copilot-cli": "copilot",
  cline: "cline",
  roo: "roo",
  "roo-code": "roo",
  kilo: "kilo",
  "kilo-code": "kilo",
  "copilot-chat": "copilot-chat",
  "vscode-copilot-chat": "copilot-chat",
  agy: "antigravity",
  antigravity: "antigravity",
  deepseek: "deepseek",
  dsh: "deepseek",
  openclaw: "openclaw",
  pi: "pi",
  omp: "oh-my-pi",
  "oh-my-pi": "oh-my-pi",
  hermes: "hermes",
  qoder: "qoder",
  mcode: "minimax-code",
  "minimax-code": "minimax-code",
  zcode: "zcode",
  codebuddy: "codebuddy",
  workbuddy: "workbuddy",
};

function mapAgent(value: unknown): AgentId | null {
  const raw = typeof value === "string" ? value.trim().toLowerCase() : "";
  if (!raw) return null;
  const normalized = raw.replace(/[ _]+/g, "-");
  if (AGENT_ALIASES[normalized]) return AGENT_ALIASES[normalized];
  if (AGENT_ALIASES[raw]) return AGENT_ALIASES[raw];
  return (AGENT_IDS as readonly string[]).includes(normalized) ? normalized as AgentId : null;
}

function text(value: unknown): string {
  if (typeof value === "string") return value.trim();
  if (typeof value === "number" && Number.isFinite(value)) return String(value);
  return "";
}

function usableModel(value: unknown): string {
  const model = text(value);
  return /^(?:unknown(?:[-_ ]model)?|none|null|undefined|auto(?:matic)?|default|synthetic)$/i.test(model)
    ? ""
    : model;
}

function addRequestId(session: SessionRecord, id: string) {
  if (!id) return;
  const ids = session.requestIds ??= [];
  if (!ids.includes(id)) ids.push(id);
}

function getScan(scans: Map<AgentId, AdapterScan>, agent: AgentId, source: "magpie" | "cc-switch") {
  let scan = scans.get(agent);
  if (!scan) {
    scan = blankScan(agent);
    scan.source = source;
    scans.set(agent, scan);
  }
  scan.detected = true;
  return scan;
}

function finishExternal(scans: Map<AgentId, AdapterScan>, options: ScanOptions): AdapterScan[] {
  return [...scans.values()].map((scan) => finishScan(scan, options));
}

function firstFile(candidates: string[]): string | null {
  for (const candidate of [...new Set(candidates)]) {
    if (candidate && isFile(candidate)) return candidate;
  }
  return null;
}

function magpieUsageFile(options: ScanOptions): string | null {
  const env = options.env ?? {};
  const configDir = env.MAGPIE_CONFIG_DIR || env.MAGPIE_HOME;
  const xdg = env.XDG_CONFIG_HOME || path.join(options.home, ".config");
  return firstFile([
    env.MAGPIE_USAGE_FILE || "",
    configDir ? path.join(configDir, "usage.jsonl") : "",
    path.join(xdg, "magpie", "usage.jsonl"),
    path.join(options.home, ".config", "magpie", "usage.jsonl"),
  ]);
}

function ccSwitchDatabase(options: ScanOptions): string | null {
  const env = options.env ?? {};
  const dataDir = env.CC_SWITCH_HOME || env.CC_SWITCH_CONFIG_DIR;
  return firstFile([
    env.CC_SWITCH_DB || "",
    dataDir ? path.join(dataDir, "cc-switch.db") : "",
    path.join(options.home, ".cc-switch", "cc-switch.db"),
    path.join(options.home, "Library", "Application Support", "cc-switch", "cc-switch.db"),
  ]);
}

function scanMagpie(options: ScanOptions): AdapterScan[] {
  const file = magpieUsageFile(options);
  if (!file) return [];
  const scans = new Map<AgentId, AdapterScan>();
  const sessions = new Map<string, SessionRecord>();
  const seen = new Set<string>();
  const raw = (() => {
    try {
      return parseJsonlText(fs.readFileSync(file, "utf8"));
    } catch {
      return [];
    }
  })();

  for (const item of raw) {
    const row = asRecord(item);
    if (!row) continue;
    const agent = mapAgent(row.agent);
    if (!agent) continue;
    const at = parseTime(row.t);
    if (at == null || !inYear(at, options.year)) continue;
    const status = num(row.status);
    if (status >= 300) continue;
    const tokens: TokenBucket = {
      input: Math.max(0, num(row.in)),
      output: Math.max(0, num(row.out)),
      cacheRead: Math.max(0, num(row.cache_read)),
      cacheWrite: Math.max(0, num(row.cache_write)),
    };
    if (!tokenTotal(tokens)) continue;

    const requestIds = [
      text(row.response_id), text(row.rid), text(row.request_id), text(row.message_id), text(row.route_id),
    ].filter(Boolean);
    if (requestIds.some((id) => seen.has(`${agent}:${id}`))) continue;
    for (const id of requestIds) seen.add(`${agent}:${id}`);
    const requestId = requestIds[0] ?? "";
    const sessionKey = text(row.native_session) || text(row.native_session_id) || text(row.session_id) || text(row.session) ||
      (requestId ? `magpie:${agent}:${requestId}` : `magpie:${agent}:${at}:${sessions.size}`);
    const key = `${agent}:${sessionKey}`;
    const session = sessions.get(key) ?? makeSession(agent, sessionKey, at, "magpie");
    touch(session, at);
    addUsage(session, tokens, usableModel(row.served) || usableModel(row.model));
    session.turns += 1;
    for (const id of requestIds) addRequestId(session, id);
    sessions.set(key, session);
    getScan(scans, agent, "magpie");
  }
  for (const scan of scans.values()) scan.sessions = [...sessions.values()].filter((entry) => entry.agent === scan.id);
  return finishExternal(scans, options);
}

function columnsOf(db: ReadonlyDb): Set<string> {
  const rows = db.prepare("PRAGMA table_info(proxy_request_logs)").iterate();
  return new Set([...rows].map((row) => text(row.name)));
}

function selectColumn(columns: Set<string>, name: string): string {
  return columns.has(name) ? `"${name}"` : `NULL AS "${name}"`;
}

function ccSwitchTokens(
  appType: string,
  input: number,
  output: number,
  cacheRead: number,
  cacheWrite: number,
  semantics: number,
): TokenBucket {
  let fresh = input;
  if (semantics === 1) {
    fresh = Math.max(0, input - cacheRead - cacheWrite);
  } else if (semantics === 0 && CACHE_INCLUSIVE_CC_SWITCH_APPS.has(appType)) {
    fresh = Math.max(0, input - cacheRead);
  }
  return {
    input: Math.max(0, fresh),
    output: Math.max(0, output),
    cacheRead: Math.max(0, cacheRead),
    cacheWrite: Math.max(0, cacheWrite),
  };
}

interface CcSwitchRow {
  agent: AgentId;
  appType: string;
  model: string;
  requestModel: string;
  input: number;
  output: number;
  cacheRead: number;
  cacheWrite: number;
  semantics: number;
  status: number;
  sessionId: string;
  at: number;
  requestId: string;
  source: string;
}

function modelTail(model: string): string {
  return model.trim().toLowerCase().split("/").pop() ?? "";
}

function sameCcSwitchRequest(proxy: CcSwitchRow, session: CcSwitchRow): boolean {
  if (proxy.agent !== session.agent) return false;
  if (Math.abs(proxy.at - session.at) > SESSION_PROXY_DEDUP_WINDOW_SECONDS * 1000) return false;
  if (proxy.input !== session.input || proxy.output !== session.output || proxy.cacheRead !== session.cacheRead) return false;
  const cacheWriteMatches = proxy.cacheWrite === session.cacheWrite ||
    (session.cacheWrite === 0 && ["codex_session", "gemini_session", "opencode_session"].includes(session.source)) ||
    (proxy.cacheWrite === 0 && proxy.semantics === 0 && session.source === "codex_session");
  if (!cacheWriteMatches) return false;

  const proxyModel = modelTail(proxy.model);
  const sessionModel = modelTail(session.model);
  if (!proxyModel || !sessionModel || proxyModel === "unknown" || sessionModel === "unknown") return true;
  if (proxyModel === sessionModel) return true;
  const requested = modelTail(proxy.requestModel);
  return (session.agent === "codex" || session.agent === "claude-code") && requested === sessionModel;
}

function scanCcSwitch(options: ScanOptions): AdapterScan[] {
  const file = ccSwitchDatabase(options);
  if (!file) return [];
  const scans = new Map<AgentId, AdapterScan>();
  const sessions = new Map<string, SessionRecord>();
  const rows: CcSwitchRow[] = [];
  const readIntoScans = (db: ReadonlyDb) => {
    if (!tableExists(db, "proxy_request_logs")) return;
    const columns = columnsOf(db);
    const fields = [
      "request_id", "app_type", "model", "request_model", "input_tokens", "output_tokens", "cache_read_tokens",
      "cache_creation_tokens", "input_token_semantics", "status_code", "session_id", "created_at",
      "data_source",
    ];
    const sql = `SELECT ${fields.map((field) => selectColumn(columns, field)).join(", ")} FROM proxy_request_logs`;
    for (const row of db.prepare(sql).iterate()) {
      const agent = mapAgent(row.app_type);
      if (!agent) continue;
      const at = parseTime(row.created_at);
      if (at == null || !inYear(at, options.year)) continue;
      const status = num(row.status_code);
      if (status >= 300) continue;
      const requestId = text(row.request_id);
      if (!requestId) continue;
      const appType = text(row.app_type).toLowerCase();
      const input = num(row.input_tokens);
      const output = num(row.output_tokens);
      const cacheRead = num(row.cache_read_tokens);
      const cacheWrite = num(row.cache_creation_tokens);
      const semantics = num(row.input_token_semantics);
      const tokens = ccSwitchTokens(appType, input, output, cacheRead, cacheWrite, semantics);
      if (!tokenTotal(tokens)) continue;
      rows.push({
        agent,
        appType,
        model: usableModel(row.model),
        requestModel: usableModel(row.request_model),
        input, output, cacheRead, cacheWrite, semantics, status,
        sessionId: text(row.session_id), at, requestId,
        source: text(row.data_source) || "proxy",
      });
    }
  };
  const databaseScan = blankScan("codex");
  scanDatabase(file, databaseScan, readIntoScans);
  const proxyRows = rows.filter((row) => row.source === "proxy" && row.status >= 200 && row.status < 300);
  const keptRows = rows.filter((row) => {
    if (!CC_SWITCH_SESSION_SOURCES.has(row.source)) return true;
    return !proxyRows.some((proxy) => sameCcSwitchRequest(proxy, row));
  });
  for (const row of keptRows) {
    const sessionKey = row.sessionId || `cc-switch:${row.agent}:${row.requestId}`;
    const key = `${row.agent}:${sessionKey}`;
    const session = sessions.get(key) ?? makeSession(row.agent, sessionKey, row.at, "cc-switch");
    const tokens = ccSwitchTokens(row.appType, row.input, row.output, row.cacheRead, row.cacheWrite, row.semantics);
    touch(session, row.at);
    addUsage(session, tokens, row.model);
    session.turns += 1;
    addRequestId(session, row.requestId);
    sessions.set(key, session);
    getScan(scans, row.agent, "cc-switch");
  }
  for (const scan of scans.values()) scan.sessions = [...sessions.values()].filter((entry) => entry.agent === scan.id);
  if (databaseScan.warnings.length) {
    for (const scan of scans.values()) scan.warnings.push(...databaseScan.warnings);
  }
  return finishExternal(scans, options);
}

export function scanExternal(options: ScanOptions): AdapterScan[] {
  const source = options.source ?? "auto";
  const scans: AdapterScan[] = [];
  if (source === "auto" || source === "magpie") scans.push(...scanMagpie(options));
  if (source === "auto" || source === "cc-switch") scans.push(...scanCcSwitch(options));
  return scans;
}
