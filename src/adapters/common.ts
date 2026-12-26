import type { AdapterScan, AgentId, ScanOptions, SessionRecord, TokenBucket } from "../types.js";
import { AGENT_LABELS } from "../types.js";
import { emptyTokens } from "../util/time.js";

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
): SessionRecord {
  return {
    agent,
    sessionKey,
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

export function addUsage(session: SessionRecord, tokens: TokenBucket, model?: string) {
  session.tokens.input += Math.max(0, tokens.input);
  session.tokens.output += Math.max(0, tokens.output);
  session.tokens.cacheRead += Math.max(0, tokens.cacheRead);
  session.tokens.cacheWrite += Math.max(0, tokens.cacheWrite);
  if (model && !session.model) session.model = model;
}

export function finishScan(scan: AdapterScan, options: ScanOptions): AdapterScan {
  scan.sessions = scan.sessions.filter((session) => {
    const stamps = session.activity.length ? session.activity : [session.startedAt];
    return stamps.some((ms) => new Date(ms).getFullYear() === options.year);
  });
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
  } catch (error) {
    const message = error instanceof Error ? error.message : "scan failed";
    scan.warnings.push(message.slice(0, 160));
  }
  return finishScan(scan, options);
}
