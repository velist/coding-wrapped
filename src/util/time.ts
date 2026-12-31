export function parseTime(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) {
    if (value > 1e17) return Math.floor(value / 1e6);
    if (value > 1e14) return Math.floor(value / 1e3);
    if (value > 1e12) return value;
    if (value > 1e9) return value * 1000;
    return null;
  }
  if (typeof value === "string" && value.trim()) {
    const asNum = Number(value);
    if (Number.isFinite(asNum) && asNum > 1e9) return parseTime(asNum);
    const ms = Date.parse(value);
    return Number.isFinite(ms) ? ms : null;
  }
  return null;
}

export function inYear(ms: number, year: number): boolean {
  const d = new Date(ms);
  return d.getFullYear() === year;
}

export function localDateKey(ms: number): string {
  const d = new Date(ms);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function isoDate(ms: number): string {
  return localDateKey(ms);
}

export function formatMd(ms: number): string {
  const d = new Date(ms);
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${m}.${day}`;
}

export function formatHm(ms: number): string {
  const d = new Date(ms);
  const h = String(d.getHours()).padStart(2, "0");
  const min = String(d.getMinutes()).padStart(2, "0");
  return `${h}:${min}`;
}

export function weekLabel(ms: number): string {
  const d = new Date(ms);
  const start = new Date(d.getFullYear(), 0, 1);
  const day = Math.floor((d.getTime() - start.getTime()) / 86400000);
  const week = Math.floor(day / 7) + 1;
  return `${d.getFullYear()}-W${String(week).padStart(2, "0")}`;
}

export function emptyTokens() {
  return { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 };
}

export function addTokens(
  a: { input: number; output: number; cacheRead: number; cacheWrite: number; cacheWrite1h?: number },
  b: { input: number; output: number; cacheRead: number; cacheWrite: number; cacheWrite1h?: number },
) {
  a.input += b.input;
  a.output += b.output;
  a.cacheRead += b.cacheRead;
  a.cacheWrite += b.cacheWrite;
  if (b.cacheWrite1h != null || a.cacheWrite1h != null) {
    a.cacheWrite1h = (a.cacheWrite1h ?? 0) + (b.cacheWrite1h ?? 0);
  }
}

export function tokenTotal(t: {
  input: number;
  output: number;
  cacheRead: number;
  cacheWrite: number;
}): number {
  return t.input + t.output + t.cacheRead + t.cacheWrite;
}
