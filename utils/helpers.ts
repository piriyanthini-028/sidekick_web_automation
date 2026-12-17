/** Small, framework-agnostic helpers used across specs. */

/** Extract the first integer from a string, e.g. "4 registered clients" -> 4. */
export function firstInt(text: string | null): number {
  if (!text) return NaN;
  const m = text.replace(/,/g, '').match(/-?\d+/);
  return m ? parseInt(m[0], 10) : NaN;
}

/** Extract all integers from a string, e.g. "3 branches • 3 with admin" -> [3, 3]. */
export function allInts(text: string | null): number[] {
  if (!text) return [];
  return (text.replace(/,/g, '').match(/-?\d+/g) ?? []).map((n) => parseInt(n, 10));
}

/** Extract a percentage number, e.g. "100.0%" -> 100, "76%" -> 76. */
export function parsePercent(text: string | null): number {
  if (!text) return NaN;
  const m = text.match(/-?\d+(\.\d+)?/);
  return m ? parseFloat(m[0]) : NaN;
}

/** Rate = part / total * 100, guarding divide-by-zero (returns 0, never NaN/Infinity). */
export function rate(part: number, total: number): number {
  if (!total || total <= 0) return 0;
  return (part / total) * 100;
}

/** Round to n decimals for tolerant percentage comparison. */
export function round(n: number, decimals = 1): number {
  const f = 10 ** decimals;
  return Math.round(n * f) / f;
}
