import type { AdapterScan, AgentId, ScanOptions, SessionRecord, TokenBucket, UsageSource } from "../types.js";
import { AGENT_LABELS } from "../types.js";
import { asRecord, num } from "../util/jsonl.js";
import { countPhrases, extractUserText } from "../util/phrases.js";
import { addTokens, emptyTokens, inYear, tokenTotal } from "../util/time.js";

export function blankScan(id: AgentId): AdapterScan {
  return {
    id,
    label: AGENT_LABELS[id],
    detected: false,
    sessions: [],
    warnings: [],
    coverageStart: null,
    coverageEnd: null,
  };
}

export function noteCoverage(scan: AdapterScan, ms: number | null) {
  if (ms == null) return;
  scan.coverageStart = scan.coverageStart == null ? ms : Math.min(scan.coverageStart, ms);
  scan.coverageEnd = scan.coverageEnd == null ? ms : Math.max(scan.coverageEnd, ms);
}

export function makeSession(
  agent: AgentId,
  sessionKey: string,
  startedAt: number,
  source: UsageSource = "native",
): SessionRecord {
  return {
    agent,
    sessionKey,
    source,
    startedAt,
    endedAt: startedAt,
    model: "",
    tokens: emptyTokens(),
    turns: 0,
    prompts: 0,
    polite: 0,
    pushback: 0,
    activity: [],
  };
}

export function touch(session: SessionRecord, ms: number | null) {
  if (ms == null) return;
  if (!session.startedAt || ms < session.startedAt) session.startedAt = ms;
  if (ms > session.endedAt) session.endedAt = ms;
  if (session.activity.length < 400) session.activity.push(ms);
}

export function addPrompt(session: SessionRecord, content: unknown) {
  const counts = countPhrases(extractUserText(content));
  session.prompts += 1;
  session.polite += counts.polite;
  session.pushback += counts.pushback;
}

/** OpenAI prompt totals include cache hits. Anthropic's input_tokens excludes them. */
export function messageUsage(value: unknown): TokenBucket | null {
  const usage = asRecord(value);
  if (!usage) return null;
  const details = asRecord(usage.prompt_tokens_details ?? usage.input_tokens_details);
  const cacheRead = num(usage.prompt_cache_hit_tokens ?? usage.cache_read_input_tokens ??
    usage.cache_read_tokens ?? usage.cache_read ?? usage.cached_tokens ?? details?.cached_tokens ?? usage.cacheRead);
  const cacheWrite = num(usage.cache_creation_input_tokens ?? usage.cache_write_tokens ??
    usage.prompt_cache_write_tokens ?? usage.cache_creation ?? usage.cacheWrite);
  const input = num(usage.prompt_tokens ?? usage.input_tokens ?? usage.input);
  const inclusive = usage.prompt_tokens != null || details?.cached_tokens != null;
  return {
    input: inclusive ? Math.max(0, input - cacheRead - cacheWrite) : input,
    output: num(usage.completion_tokens ?? usage.output_tokens ?? usage.output),
    cacheRead,
    cacheWrite,
  };
}

export function addUsage(session: SessionRecord, tokens: TokenBucket, model = "") {
  const usage = {
    input: Math.max(0, tokens.input),
    output: Math.max(0, tokens.output),
    cacheRead: Math.max(0, tokens.cacheRead),
    cacheWrite: Math.max(0, tokens.cacheWrite),
    ...(tokens.cacheWrite1h != null
      ? { cacheWrite1h: Math.min(Math.max(0, tokens.cacheWrite1h), Math.max(0, tokens.cacheWrite)) }
      : {}),
  };
  if (!tokenTotal(usage)) return;
  addTokens(session.tokens, usage);
  const byModel = session.modelUsage ??= new Map<string, TokenBucket>();
  const bucket = byModel.get(model) ?? emptyTokens();
  addTokens(bucket, usage);
  byModel.set(model, bucket);
  // Keep the original single-model field for callers that read individual sessions.
  if (!session.model) session.model = model;
}

export function finishScan(scan: AdapterScan, options: ScanOptions): AdapterScan {
  scan.sessions = scan.sessions.filter((session) => {
    if (!session.prompts && !session.turns && !tokenTotal(session.tokens) && session.agent !== "cursor") return false;
    return inYear(session.startedAt, options.year);
  });
  for (const session of scan.sessions) {
    noteCoverage(scan, session.startedAt);
    noteCoverage(scan, session.endedAt);
  }
  scan.detected = scan.detected || scan.sessions.length > 0;
  return scan;
}

export function safeScan(
  id: AgentId,
  options: ScanOptions,
  run: (scan: AdapterScan) => void,
): AdapterScan {
  const scan = blankScan(id);
  try {
    run(scan);
  } catch {
    scan.warnings.push("scan-failed");
  }
  return finishScan(scan, options);
}
