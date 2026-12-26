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
  const raw = model.trim();
  if (!raw) return "Unknown";
  const map: [RegExp, string][] = [
    [/claude-opus-4-5|opus-4\.5/i, "Claude Opus 4.5"],
    [/claude-sonnet-4-5|sonnet-4\.5/i, "Claude Sonnet 4.5"],
    [/claude-haiku/i, "Claude Haiku"],
    [/gpt-5\.6-sol/i, "GPT-5.6 Sol"],
    [/gpt-5\.5/i, "GPT-5.5"],
    [/gpt-5\.4/i, "GPT-5.4"],
    [/gemini-3/i, "Gemini 3"],
    [/gemini-2\.5-pro/i, "Gemini 2.5 Pro"],
    [/kimi-k2/i, "Kimi K2"],
    [/qwen/i, raw],
  ];
  for (const [re, label] of map) {
    if (re.test(raw)) return label;
  }
  return raw.replace(/[-_]/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}
