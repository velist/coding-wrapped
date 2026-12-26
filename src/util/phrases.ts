const POLITE = [
  /谢谢/g,
  /感谢/g,
  /麻烦你/g,
  /辛苦了/g,
  /\bthanks?\b/gi,
  /\bthank you\b/gi,
  /\bplease\b/gi,
  /\bpls\b/gi,
];

const PUSHBACK = [
  /不对/g,
  /报错/g,
  /重来/g,
  /错了/g,
  /不是这样/g,
  /\bfix\b/gi,
  /\berror\b/gi,
  /\bwrong\b/gi,
  /\bbug\b/gi,
  /\btry again\b/gi,
];

function countMatches(text: string, patterns: RegExp[]): number {
  let n = 0;
  for (const pattern of patterns) {
    pattern.lastIndex = 0;
    const found = text.match(pattern);
    if (found) n += found.length;
  }
  return n;
}

export function countPhrases(text: string): { polite: number; pushback: number } {
  if (!text) return { polite: 0, pushback: 0 };
  const clipped = text.length > 4000 ? text.slice(0, 4000) : text;
  return {
    polite: countMatches(clipped, POLITE),
    pushback: countMatches(clipped, PUSHBACK),
  };
}

export function extractUserText(value: unknown, depth = 0): string {
  if (depth > 4 || value == null) return "";
  if (typeof value === "string") return value;
  if (Array.isArray(value)) {
    return value.map((item) => extractUserText(item, depth + 1)).join("\n");
  }
  if (typeof value === "object") {
    const rec = value as Record<string, unknown>;
    const bits: string[] = [];
    for (const key of ["text", "content", "message", "prompt", "input", "display", "parts"]) {
      if (key in rec) bits.push(extractUserText(rec[key], depth + 1));
    }
    return bits.join("\n");
  }
  return "";
}
