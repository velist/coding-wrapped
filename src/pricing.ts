import { looksSensitive } from "./privacy.js";

/** USD per 1M tokens. This is a small, explicit offline table. */
export interface ModelPrice {
  match: RegExp;
  input: number;
  output: number;
  cacheRead: number;
  /** null means the provider does not publish a directly comparable write price. */
  cacheWrite: number | null;
  /** Optional 1-hour cache-write price, in USD per 1M tokens. */
  cacheWrite1h?: number | null;
}

/** The price-table month shown in the report disclaimer. */
export const PRICE_TABLE_DATE = "2026-12";
/** Fixed display-only conversion used for the CNY view. */
export const USD_TO_CNY = 7.25;

/**
 * Public standard-rate approximations for model ids that can be identified in
 * local logs. A missing match is intentionally left unpriced. The report never
 * substitutes a different model's price for an unknown id.
 */
export const PRICE_TABLE: ModelPrice[] = [
  // Anthropic, standard API rates per 1M tokens.
  { match: /claude[-_ ]?opus[-_ ]?4[._-]?5/i, input: 5, output: 25, cacheRead: 0.5, cacheWrite: 6.25, cacheWrite1h: 10 },
  { match: /claude[-_ ]?sonnet[-_ ]?4[._-]?5/i, input: 3, output: 15, cacheRead: 0.3, cacheWrite: 3.75, cacheWrite1h: 6 },
  { match: /claude[-_ ]?haiku[-_ ]?4[._-]?5/i, input: 1, output: 5, cacheRead: 0.1, cacheWrite: 1.25, cacheWrite1h: 2 },
  { match: /claude[-_ ]?opus/i, input: 15, output: 75, cacheRead: 1.5, cacheWrite: 18.75, cacheWrite1h: 30 },
  { match: /claude[-_ ]?sonnet/i, input: 3, output: 15, cacheRead: 0.3, cacheWrite: 3.75, cacheWrite1h: 6 },
  { match: /claude[-_ ]?haiku/i, input: 0.8, output: 4, cacheRead: 0.08, cacheWrite: 1, cacheWrite1h: 1.6 },

  // OpenAI, short-context standard rates. OpenAI does not list cache-write
  // tokens for these entries, so a cache-write count remains explicitly
  // unpriced instead of being silently treated as fresh input.
  { match: /gpt[-_ ]?5[._-]?4(?:$|[-_ ])/i, input: 2.5, output: 15, cacheRead: 0.25, cacheWrite: null },
  { match: /gpt[-_ ]?5[._-]?5(?:$|[-_ ])/i, input: 5, output: 30, cacheRead: 0.5, cacheWrite: null },
  { match: /gpt[-_ ]?5[._-]?2(?:$|[-_ ])/i, input: 1.75, output: 14, cacheRead: 0.175, cacheWrite: null },
  { match: /gpt[-_ ]?5[._-]?1(?:$|[-_ ])/i, input: 1.25, output: 10, cacheRead: 0.125, cacheWrite: null },
  { match: /gpt[-_ ]?4[._-]?1(?:$|[-_ ])/i, input: 2, output: 8, cacheRead: 0.5, cacheWrite: null },
  { match: /gpt[-_ ]?4o(?:$|[-_ ])/i, input: 2.5, output: 10, cacheRead: 1.25, cacheWrite: null },

  // Google publishes model-family token prices. These entries cover ids
  // commonly emitted by Gemini CLI without claiming a price for every alias.
  { match: /gemini[-_ ]?2[._-]?5[-_ ]?pro/i, input: 1.25, output: 10, cacheRead: 0.31, cacheWrite: 1.25 },
  { match: /gemini[-_ ]?2[._-]?5[-_ ]?flash/i, input: 0.3, output: 2.5, cacheRead: 0.075, cacheWrite: 0.3 },
  { match: /gemini[-_ ]?3/i, input: 1.25, output: 10, cacheRead: 0.31, cacheWrite: 1.25 },

  // Other model families with stable public token price entries used by the
  // supported collectors. Unknown variants still stay unpriced.
  { match: /kimi[-_ ]?k2[._-]?5/i, input: 0.6, output: 2.5, cacheRead: 0.15, cacheWrite: 0.6 },
  { match: /qwen[-_ ]?(?:3|2[._-]?5)/i, input: 0.4, output: 1.2, cacheRead: 0.1, cacheWrite: 0.4 },
  { match: /deepseek[-_ ]?(?:v3|v4|r1|flash)/i, input: 0.27, output: 1.1, cacheRead: 0.03, cacheWrite: null },
  { match: /glm[-_ ]?(?:4|5)/i, input: 0.5, output: 0.5, cacheRead: 0.1, cacheWrite: null },
  { match: /minimax[-_ ]?(?:m2|m1|text)/i, input: 1, output: 8, cacheRead: 0.1, cacheWrite: null },
  { match: /grok[-_ ]?(?:4|3|2)/i, input: 3, output: 15, cacheRead: 0.75, cacheWrite: null },
];

export interface TokenParts {
  input: number;
  output: number;
  cacheRead: number;
  cacheWrite: number;
  cacheWrite1h?: number;
}

export interface CostBreakdownUsd {
  input: number;
  output: number;
  cacheRead: number;
  cacheWrite: number;
  total: number;
  cacheSaved: number;
  unsupportedCacheWriteTokens: number;
}

export function priceFor(model: string): ModelPrice | null {
  const raw = model.trim();
  if (!raw || !prettyModel(raw)) return null;
  return PRICE_TABLE.find((row) => row.match.test(raw)) ?? null;
}

export function estimateCostBreakdownUsd(model: string, tokens: TokenParts): CostBreakdownUsd {
  const price = priceFor(model);
  if (!price) {
    return {
      input: 0, output: 0, cacheRead: 0, cacheWrite: 0, total: 0,
      cacheSaved: 0, unsupportedCacheWriteTokens: tokens.cacheWrite,
    };
  }
  const input = tokens.input * price.input / 1_000_000;
  const output = tokens.output * price.output / 1_000_000;
  const cacheRead = tokens.cacheRead * price.cacheRead / 1_000_000;
  const cacheWrite1h = Math.min(Math.max(0, tokens.cacheWrite1h ?? 0), Math.max(0, tokens.cacheWrite));
  const cacheWrite5m = Math.max(0, tokens.cacheWrite - cacheWrite1h);
  const cacheWrite = price.cacheWrite == null ? 0
    : cacheWrite5m * price.cacheWrite / 1_000_000 +
      (price.cacheWrite1h == null ? 0 : cacheWrite1h * price.cacheWrite1h / 1_000_000);
  const total = input + output + cacheRead + cacheWrite;
  const unsupportedCacheWriteTokens = price.cacheWrite == null
    ? tokens.cacheWrite
    : price.cacheWrite1h == null ? cacheWrite1h : 0;
  return {
    input,
    output,
    cacheRead,
    cacheWrite,
    total,
    cacheSaved: tokens.cacheRead * Math.max(0, price.input - price.cacheRead) / 1_000_000,
    unsupportedCacheWriteTokens,
  };
}

/** Returns zero for an unrecognised model. Callers can inspect priceFor(). */
export function estimateCostUsd(model: string, tokens: TokenParts): number {
  return estimateCostBreakdownUsd(model, tokens).total;
}

export function prettyModel(model: string): string {
  // Accept a model id (optionally provider-qualified), never arbitrary transcript text.
  if (looksSensitive(model) || !/^(?:[\w.-]+\/){0,3}[\p{L}\d][\p{L}\d ._:+()\[\]-]{0,95}$/u.test(model.trim())) return "";
  const id = model.trim().split("/").pop()!.trim();
  if (/^(?:unknown(?:[-_ ]model)?|none|null|undefined|auto(?:matic)?|default|synthetic|cursor|agent-loop|subagent|orchestrator_mode|model_placeholder_.*)$/i.test(id)) return "";
  // Format only exact variants. Prefix matches would merge K2.5 into K2, or Flash into Pro.
  const label = id.replace(/^(claude-(?:opus|sonnet|haiku)-\d+)-(\d)(?=-|$)/i, "$1.$2")
    .replace(/[-_]/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
  return label.replace(/^deepseek\b/i, "DeepSeek").replace(/^gpt /i, "GPT-")
    .replace(/^kimi\b/i, "Kimi").replace(/^qwen/i, "Qwen").replace(/^glm /i, "GLM-");
}
