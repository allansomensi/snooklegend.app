// What the charts share: the top of their scale, which columns get a label.

/** A round number at or above `v` (1, 2 or 5 × a power of ten). */
export function niceMax(v: number): number {
  if (!(v > 0)) return 1;
  const p = Math.pow(10, Math.floor(Math.log10(v)));
  for (const k of [1, 2, 5, 10]) if (k * p >= v) return k * p;
  return 10 * p;
}

/** The columns that get a label: every `every`, or every 2×, 4×… that when
 * they would run into each other; the last one when there is room. */
export function tickIndexes(labels: string[], every: number, step: number): Set<number> {
  const n = labels.length;
  if (!every || !n) return new Set<number>();
  const room = Math.max(...labels.map((l) => l.length)) * 6.5 + 10;
  let ev = every;
  while (ev * step < room && ev < n) ev *= 2;
  const out = new Set<number>();
  for (let k = 0; k < n; k += ev) out.add(k);
  const last = Math.floor((n - 1) / ev) * ev;
  if (last !== n - 1 && (n - 1 - last) * step >= room) out.add(n - 1);
  return out;
}

/**
 * A chart is drawn at the width of its place (a phone's or a wide screen's),
 * not scaled from a fixed one: its words stay the size of the page's. Until
 * the place is measured, `fallback`. A narrow chart is a little lower.
 */
export function chartSize(measured: number, fallback: number, height: number) {
  const W = Math.max(240, measured || fallback);
  const H = Math.round(height * Math.min(1, Math.max(0.72, W / 640)));
  return { W, H };
}

/** One line of a chart's tip: a swatch, a name, a value. */
export interface TipRow {
  name: string;
  value: string;
  /** The swatch's classes ("sw-bar c-accent", "sw-line c-info"…). */
  sw?: string;
}
