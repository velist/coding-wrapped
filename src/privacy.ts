const PATHISH =
  /(?:[A-Za-z]:\\|\/(?:Users|home|opt|var|tmp|private)\/|\\\\|~\/|\.jsonl|\.vscdb|state\.vscdb)/i;
const SECRETISH =
  /(?:sk-[A-Za-z0-9]{8,}|ghp_[A-Za-z0-9]{8,}|xox[baprs]-|AKIA[0-9A-Z]{8,}|BEGIN (?:RSA |OPENSSH )?PRIVATE KEY)/i;
const CODEISH = /(?:function\s*\(|=>\s*\{|console\.log\(|SELECT\s+\*\s+FROM)/i;

export function looksSensitive(value: string): boolean {
  return PATHISH.test(value) || SECRETISH.test(value) || CODEISH.test(value);
}

export function sanitizeLabel(value: string, fallback = "Unknown"): string {
  const trimmed = value.replace(/\s+/g, " ").trim();
  if (!trimmed) return fallback;
  if (looksSensitive(trimmed)) return fallback;
  if (trimmed.length > 48) return trimmed.slice(0, 48);
  return trimmed;
}

export function assertReportPrivacy(report: unknown): string[] {
  const leaks: string[] = [];
  const walk = (value: unknown, trail: string) => {
    if (typeof value === "string") {
      if (looksSensitive(value)) leaks.push(`${trail}: ${value.slice(0, 80)}`);
      return;
    }
    if (Array.isArray(value)) {
      value.forEach((item, i) => walk(item, `${trail}[${i}]`));
      return;
    }
    if (value && typeof value === "object") {
      for (const [k, v] of Object.entries(value)) walk(v, trail ? `${trail}.${k}` : k);
    }
  };
  walk(report, "");
  return leaks;
}
