import { looksSensitive } from "./privacy.js";

export interface ModelPrice {
  match: RegExp;
  input: number;
  output: number;
  cacheRead: number;
  cacheWrite: number;
}

/** USD per 1M tokens. Embedded 2026 list-price estimates; fully offline. */
export const PRICE_TABLE: ModelPrice[] = [
  { match: /opus-4\.5|opus 4\.5|claude-opus-4-5/i, input: 5, output: 25, cacheRead: 0.5, cacheWrite: 6.25 },
  { match: /opus/i, input: 15, output: 75, cacheRead: 1.5, cacheWrite: 18.75 },
  { match: /sonnet-4\.5|sonnet 4\.5|claude-sonnet-4-5/i, input: 3, output: 15, cacheRead: 0.3, cacheWrite: 3.75 },
  { match: /sonnet/i, input: 3, output: 15, cacheRead: 0.3, cacheWrite: 3.75 },
  { match: /haiku/i, input: 0.8, output: 4, cacheRead: 0.08, cacheWrite: 1 },
  { match: /gpt-5\.4|gpt-5\.5|gpt-5\.6/i, input: 1.25, output: 10, cacheRead: 0.125, cacheWrite: 1.25 },
  { match: /gpt-5/i, input: 1.25, output: 10, cacheRead: 0.125, cacheWrite: 1.25 },
  { match: /gpt-4\.1|o3|o4/i, input: 2, output: 8, cacheRead: 0.5, cacheWrite: 2 },
  { match: /gemini-3|gemini-2\.5-pro|gemini-2.5-pro/i, input: 1.25, output: 10, cacheRead: 0.31, cacheWrite: 1.25 },
  { match: /gemini/i, input: 0.3, output: 2.5, cacheRead: 0.075, cacheWrite: 0.3 },
  { match: /kimi/i, input: 0.6, output: 2.5, cacheRead: 0.15, cacheWrite: 0.6 },
  { match: /qwen/i, input: 0.4, output: 1.2, cacheRead: 0.1, cacheWrite: 0.4 },
  { match: /composer|cursor/i, input: 1.25, output: 10, cacheRead: 0.125, cacheWrite: 1.25 },
  { match: /copilot|gpt-4o/i, input: 2.5, output: 10, cacheRead: 1.25, cacheWrite: 2.5 },
];

const FALLBACK: ModelPrice = {
  match: /.*/,
  input: 3,
  output: 15,
  cacheRead: 0.3,
  cacheWrite: 3.75,
};

export function priceFor(model: string): ModelPrice {
  return PRICE_TABLE.find((row) => row.match.test(model)) ?? FALLBACK;
}

export function estimateCostUsd(
  model: string,
  tokens: { input: number; output: number; cacheRead: number; cacheWrite: number },
): number {
  const price = priceFor(model);
  return (
    (tokens.input * price.input +
      tokens.output * price.output +
      tokens.cacheRead * price.cacheRead +
      tokens.cacheWrite * price.cacheWrite) /
    1_000_000
  );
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
