import fs from "node:fs";
import path from "node:path";
import { gunzipSync } from "node:zlib";
import type { AdapterScan, AgentId, ScanOptions, SessionRecord, TokenBucket, UsageEvent } from "../types.js";
import { AGENT_IDS } from "../types.js";
import { isFile } from "../util/fs.js";
import { asRecord, num, parseJsonlText } from "../util/jsonl.js";
import { inYear, localDateKey, parseTime, tokenTotal } from "../util/time.js";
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

function ledgerDate(value: unknown): number | null {
  const raw = text(value);
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(raw);
  if (match) {
    // CC Switch stores rollup dates as local calendar dates. Constructing the
    // date in local time avoids dropping Jan 1 or Dec 31 in western timezones.
    const at = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3])).getTime();
    return Number.isFinite(at) ? at : null;
  }
  return parseTime(value);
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

function addUsageEvent(session: SessionRecord, event: UsageEvent) {
  (session.usageEvents ??= []).push({
    ...event,
    tokens: { ...event.tokens },
  });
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
  const candidates = [
    env.MAGPIE_USAGE_FILE || "",
    configDir ? path.join(configDir, "usage.jsonl") : "",
    path.join(xdg, "magpie", "usage.jsonl"),
    path.join(options.home, ".config", "magpie", "usage.jsonl"),
  ];
  for (const candidate of [...new Set(candidates)]) {
    if (!candidate) continue;
    if (isFile(candidate) || fs.existsSync(path.join(path.dirname(candidate), "usage-archive"))) return candidate;
  }
  return firstFile(candidates);
}

/**
 * Magpie treats usage.jsonl and usage-archive/usage-*.jsonl(.gz) as one
 * append-only ledger. A rotated part can briefly exist in both plain and
 * gzip form, so prefer the gzip copy for the same numbered part.
 */
function magpieUsageFiles(options: ScanOptions): string[] {
  const live = magpieUsageFile(options);
  if (!live) return [];
  const archive = path.join(path.dirname(live), "usage-archive");
  const parts = new Map<string, { plain?: string; gzip?: string }>();
  try {
    for (const name of fs.readdirSync(archive)) {
      const match = /^(usage-\d+\.jsonl)(\.gz)?$/.exec(name);
      if (!match) continue;
      const entry = parts.get(match[1]) ?? {};
      if (match[2]) entry.gzip = path.join(archive, name);
      else entry.plain = path.join(archive, name);
      parts.set(match[1], entry);
    }
  } catch {
    // The live file is still useful when there is no readable archive.
  }
  const archived = [...parts.entries()]
    .sort(([a], [b]) => a.localeCompare(b, undefined, { numeric: true }))
    .map(([, pair]) => pair.gzip || pair.plain)
    .filter((file): file is string => Boolean(file));
  return [...archived, live].filter((file, index, all) => all.indexOf(file) === index && isFile(file));
}

function readMagpieFile(file: string): unknown[] {
  try {
    const data = fs.readFileSync(file);
    const text = file.endsWith(".gz")
      ? gunzipSync(data).toString("utf8")
      : data.toString("utf8");
    return parseJsonlText(text);
  } catch {
    return [];
  }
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
  const files = magpieUsageFiles(options);
  if (!files.length) return [];
  const scans = new Map<AgentId, AdapterScan>();
  const sessions = new Map<string, SessionRecord>();
  const seen = new Set<string>();
  const raw = files.flatMap((file) => readMagpieFile(file));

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
    const cacheWrite1h = Math.min(tokens.cacheWrite, Math.max(0, num(row.cache_write_1h)));
    if (cacheWrite1h > 0) tokens.cacheWrite1h = cacheWrite1h;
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
    addUsageEvent(session, {
      at,
      tokens,
      model: usableModel(row.served) || usableModel(row.model),
      requestId,
    });
    if (row.cache_unknown === true || row.cache_unknown === 1 || row.cache_unknown === "true" ||
      row.magpie_cache_unknown === true || row.magpie_cache_unknown === 1 || row.magpie_cache_unknown === "true") {
      session.cacheUnknownTokens = (session.cacheUnknownTokens ?? 0) +
        tokens.input + tokens.cacheRead + tokens.cacheWrite;
      session.cacheUnknownCalls = (session.cacheUnknownCalls ?? 0) + 1;
    }
    session.turns += 1;
    for (const id of requestIds) addRequestId(session, id);
    sessions.set(key, session);
    getScan(scans, agent, "magpie");
  }
  for (const scan of scans.values()) scan.sessions = [...sessions.values()].filter((entry) => entry.agent === scan.id);
  return finishExternal(scans, options);
}

function columnsOf(db: ReadonlyDb, table: string): Set<string> {
  // Only call this with the two fixed CC Switch table names below.
  const rows = db.prepare(`PRAGMA table_info(${table})`).iterate();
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
  // This mirrors CC Switch's fresh_input_sql. Semantics 2 already stores
  // fresh input. Semantics 1 and 0 are cache-inclusive only for apps whose
  // parser reports input that way. When the stored input is smaller than the
  // cache fields, retain it instead of inventing a zero value.
  if (CACHE_INCLUSIVE_CC_SWITCH_APPS.has(appType) && semantics === 1 && input >= cacheRead + cacheWrite) {
    fresh = input - cacheRead - cacheWrite;
  } else if (CACHE_INCLUSIVE_CC_SWITCH_APPS.has(appType) && semantics === 0 && input >= cacheRead) {
    fresh = input - cacheRead;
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
  rollup?: boolean;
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
    if (tableExists(db, "proxy_request_logs")) {
      const columns = columnsOf(db, "proxy_request_logs");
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
    }

    // CC Switch rolls old request rows into daily aggregates and deletes the
    // details. Reading only proxy_request_logs therefore loses older usage.
    if (tableExists(db, "usage_daily_rollups")) {
      const columns = columnsOf(db, "usage_daily_rollups");
      const fields = [
        "date", "app_type", "provider_id", "model", "request_model", "pricing_model", "input_tokens",
        "output_tokens", "cache_read_tokens", "cache_creation_tokens", "input_token_semantics", "request_count",
        "success_count",
      ];
      const sql = `SELECT ${fields.map((field) => selectColumn(columns, field)).join(", ")} FROM usage_daily_rollups`;
      for (const row of db.prepare(sql).iterate()) {
        const agent = mapAgent(row.app_type);
        if (!agent) continue;
        const at = ledgerDate(row.date);
        if (at == null || !inYear(at, options.year)) continue;
        const appType = text(row.app_type).toLowerCase();
        const input = num(row.input_tokens);
        const output = num(row.output_tokens);
        const cacheRead = num(row.cache_read_tokens);
        const cacheWrite = num(row.cache_creation_tokens);
        const semantics = num(row.input_token_semantics);
        const aggregate = ccSwitchTokens(appType, input, output, cacheRead, cacheWrite, semantics);
        if (!tokenTotal(aggregate)) continue;
        const key = [
          text(row.date), appType, text(row.provider_id), usableModel(row.model),
          usableModel(row.request_model), usableModel(row.pricing_model),
        ].join("\u001f");
        const count = Math.max(0, Math.floor(num(row.success_count))) || 1;
        const split = (value: number, index: number) => {
          const base = Math.floor(value / count);
          return base + (index < value % count ? 1 : 0);
        };
        const sessionId = `cc-switch-day:${key}`;
        for (let index = 0; index < count; index += 1) {
          const requestId = `${sessionId}:${index}`;
          rows.push({
            agent,
            appType,
            model: usableModel(row.model),
            requestModel: usableModel(row.request_model),
            input: split(aggregate.input, index),
            output: split(aggregate.output, index),
            cacheRead: split(aggregate.cacheRead, index),
            cacheWrite: split(aggregate.cacheWrite, index),
            semantics: 2,
            status: 200,
            sessionId,
            at,
            requestId,
            source: "rollup",
            rollup: true,
          });
        }
      }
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
    addUsageEvent(session, {
      at: row.at,
      tokens,
      model: row.model,
      requestId: row.requestId,
      rollup: row.rollup,
    });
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

function eventPrompt(event: UsageEvent): number {
  return event.tokens.input + event.tokens.cacheRead + event.tokens.cacheWrite;
}

function sameExternalEvent(a: UsageEvent, b: UsageEvent): boolean {
  return Math.abs(a.at - b.at) <= SESSION_PROXY_DEDUP_WINDOW_SECONDS * 1000 &&
    eventPrompt(a) === eventPrompt(b) && a.tokens.output === b.tokens.output;
}

function rebuildExternalSession(session: SessionRecord, events: UsageEvent[]): SessionRecord | null {
  if (!events.length) return null;
  const rebuilt: SessionRecord = {
    ...session,
    startedAt: events[0].at,
    endedAt: events[0].at,
    model: "",
    tokens: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 },
    modelUsage: new Map(),
    usageEvents: events,
    requestIds: [],
    turns: 0,
    activity: [],
  };
  for (const event of events) {
    touch(rebuilt, event.at);
    addUsage(rebuilt, event.tokens, event.model);
    rebuilt.turns += 1;
    rebuilt.activity.push(event.at);
    if (event.requestId) addRequestId(rebuilt, event.requestId);
  }
  return rebuilt;
}

/**
 * Magpie's CC Switch bridge matches request-level prompt and output totals in
 * a ten-minute window. Apply the same reconciliation when both ledgers are
 * selected directly, before the native-session preference runs.
 */
function dedupeExternalSources(magpie: AdapterScan[], ccSwitch: AdapterScan[]): AdapterScan[] {
  const magpieEvents = magpie.flatMap((scan) => scan.sessions.flatMap((session) =>
    (session.usageEvents ?? []).map((event) => ({ agent: session.agent, event }))));
  const used = new Set<number>();
  const byAgentDay = new Set(magpieEvents.map(({ agent, event }) => `${agent}\u001f${localDateKey(event.at)}`));
  const indexByAgent = new Map<AgentId, number[]>();
  magpieEvents.forEach(({ agent }, index) => {
    const list = indexByAgent.get(agent) ?? [];
    list.push(index);
    indexByAgent.set(agent, list);
  });

  const next = ccSwitch.flatMap((scan) => {
    const sessions = scan.sessions.map((session) => {
      const events = session.usageEvents;
      if (!events?.length) return session;
      const kept: UsageEvent[] = [];
      for (const event of events) {
        // A daily rollup is synthetic. CC Switch itself skips a whole agent
        // day when Magpie already has a record for that day, so it cannot
        // duplicate an archived Magpie ledger.
        if (event.rollup && byAgentDay.has(`${session.agent}\u001f${localDateKey(event.at)}`)) continue;
        const candidates = indexByAgent.get(session.agent) ?? [];
        let matched = -1;
        let closest = Number.POSITIVE_INFINITY;
        for (const index of candidates) {
          if (used.has(index) || !sameExternalEvent(magpieEvents[index].event, event)) continue;
          const distance = Math.abs(magpieEvents[index].event.at - event.at);
          if (distance < closest) {
            matched = index;
            closest = distance;
          }
        }
        if (matched >= 0) used.add(matched);
        else kept.push(event);
      }
      return rebuildExternalSession(session, kept);
    }).filter((session): session is SessionRecord => Boolean(session));
    if (!sessions.length) return [];
    return [{ ...scan, sessions }];
  });
  return [...magpie, ...next];
}

export function scanExternal(options: ScanOptions): AdapterScan[] {
  const source = options.source ?? "auto";
  if (source === "magpie") return scanMagpie(options);
  if (source === "cc-switch") return scanCcSwitch(options);
  return dedupeExternalSources(scanMagpie(options), scanCcSwitch(options));
}
