"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { useLocale } from "../providers/locale";

/**
 * A chart is drawn at the width of its place (a phone's or a wide screen's),
 * not scaled from a fixed one: its words stay the size of the page's. Until
 * the place is measured, `fallback`. A narrow chart is a little lower.
 */
function useChartSize(fallback: number, height: number) {
  const box = useRef<HTMLDivElement>(null);
  const [measured, setMeasured] = useState(0);
  useEffect(() => {
    const el = box.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(([e]) => setMeasured(Math.round(e.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const W = Math.max(240, measured || fallback);
  const H = Math.round(height * Math.min(1, Math.max(0.72, W / 640)));
  return { box, W, H };
}

/** The columns that get a label: every `every`, or every 2×, 4×… that when
 * they would run into each other; the last one when there is room. */
function tickIndexes(labels: string[], every: number, step: number) {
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

function niceMax(v: number) {
  if (!(v > 0)) return 1;
  const p = Math.pow(10, Math.floor(Math.log10(v)));
  for (const k of [1, 2, 5, 10]) if (k * p >= v) return k * p;
  return 10 * p;
}

/** One line of a chart's tip: a swatch, a name, a value. */
export interface TipRow {
  name: string;
  value: string;
  /** The swatch's classes ("sw-bar c-accent", "sw-line c-info"…). */
  sw?: string;
}

/** The column under the pointer (or the finger), for the tip and the
 * crosshair; nothing once it leaves. */
function useHover() {
  const [hover, setHover] = useState<number | null>(null);
  const bind = (k: number) => ({
    onPointerEnter: () => setHover(k),
    onPointerDown: () => setHover(k),
    onPointerLeave: () => setHover((h) => (h === k ? null : h)),
  });
  return { hover, bind, clear: () => setHover(null) };
}

/** The tip of a chart at (x, y) of its drawing (W wide): above the point,
 * kept inside the chart's width. */
export function ChartTip({ x, y, W, title, rows }: { x: number; y: number | string; W: number; title: ReactNode; rows: TipRow[] }) {
  const pct = (x / W) * 100;
  const side = pct > 80 ? " right" : pct < 14 ? " left" : "";
  return (
    <div className={"chart-tip" + side} style={{ left: pct + "%", top: y }} role="presentation">
      <div className="tip-title">{title}</div>
      {rows.map((r, k) => (
        <div key={k} className="tip-row">
          {r.sw ? <i className={r.sw} /> : null}
          <span>{r.name}</span>
          <b>{r.value}</b>
        </div>
      ))}
    </div>
  );
}

export interface Series {
  values: number[];
  name: string;
  /** c-accent, c-success or c-info. */
  cls: string;
  format?: (v: number) => string;
  /** A class per column (bars only): columns of different kinds. */
  classes?: string[];
  /** The legend's keys when the columns have classes of their own. */
  keys?: [string, string][];
}

/** Bars (and optionally a line) over evenly spaced columns, in SVG, with a
 * tip per column. */
export function Chart({ labels, titles, bars, line, every = 6, height = 200, unit = "", width = 960 }: {
  labels: string[];
  titles: string[];
  bars: Series;
  line?: Series;
  /** A label every this many columns (0: none). */
  every?: number;
  height?: number;
  unit?: string;
  width?: number;
}) {
  const { fmtNum } = useLocale();
  const { box, W, H } = useChartSize(width, height);
  const left = 46;
  const right = 14;
  const top = 12;
  const bottom = every ? 24 : 8;
  const n = labels.length;
  const max = niceMax(Math.max(0, ...bars.values, ...(line ? line.values : [])));
  const fmt = bars.format || ((v: number) => fmtNum(Math.round(v * 10) / 10));
  const step = (W - left - right) / Math.max(1, n);
  const x = (k: number) => left + step * k + step / 2;
  const y = (v: number) => top + (H - top - bottom) * (1 - v / max);
  const bw = Math.max(1.5, step * 0.66);
  const ticks = tickIndexes(labels, every, step);
  const { hover, bind, clear } = useHover();
  return (
    <div className="chart-wrap" ref={box} onPointerLeave={clear}>
      <div className="legend">
        {bars.keys ? (
          bars.keys.map(([name, cls]) => (
            <span key={name} className="key">
              <i className={"sw-bar " + cls} />
              {name}
            </span>
          ))
        ) : (
          <span className="key">
            <i className={"sw-bar " + bars.cls} />
            {bars.name}
          </span>
        )}
        {line ? (
          <span className="key">
            <i className={"sw-line " + line.cls} />
            {line.name}
          </span>
        ) : null}
      </div>
      <div className="chart-plot">
      <svg viewBox={`0 0 ${W} ${H}`} className={"chart" + (hover !== null ? " hovering" : "")} role="img" aria-label={bars.name + (line ? " · " + line.name : "")}>
        {hover !== null ? <rect x={left + step * hover} y={top} width={step} height={H - top - bottom} className="band" /> : null}
        {[0, 0.5, 1].map((f) => {
          const yy = y(max * f);
          return (
            <g key={f}>
              <line x1={left} x2={W - right} y1={yy} y2={yy} className={"grid-line" + (f === 0 ? " base" : "")} />
              <text x={left - 8} y={yy + 4} className="axis" textAnchor="end">
                {fmt(max * f)}
              </text>
            </g>
          );
        })}
        {bars.values.map((v, k) => {
          if (!(v > 0)) return null;
          const h = Math.max(1.5, y(0) - y(v));
          return <rect key={k} x={x(k) - bw / 2} y={y(0) - h} width={bw} height={h} rx={Math.min(3, bw / 3)} className={"col " + (bars.classes?.[k] || bars.cls) + (hover === k ? " on" : "")} />;
        })}
        {line ? (
          <>
            <polyline points={line.values.map((v, k) => x(k).toFixed(1) + "," + y(v).toFixed(1)).join(" ")} className={"line " + line.cls} />
            {line.values.map((v, k) => (v > 0 && (hover === k || n <= 31) ? <circle key={k} cx={x(k)} cy={y(v)} r={hover === k ? 4 : 2.6} className={"dot " + line.cls} /> : null))}
          </>
        ) : null}
        {labels.map((l, k) =>
          ticks.has(k) ? (
            <text key={k} x={x(k)} y={H - 6} className="axis" textAnchor="middle">
              {l}
            </text>
          ) : null,
        )}
        {labels.map((_, k) => (
          <rect key={k} x={left + step * k} y={top} width={step} height={H - top - bottom} className="hit" {...bind(k)} />
        ))}
      </svg>
      {hover !== null ? (
        <ChartTip x={x(hover)} W={W} y={Math.min(y(bars.values[hover] || 0), line ? y(line.values[hover] || 0) : H)}
          title={titles[hover] || labels[hover]}
          rows={[
            { name: bars.keys && bars.classes ? bars.keys.find(([, c]) => c === bars.classes?.[hover])?.[0] || bars.name : bars.name, value: fmt(bars.values[hover] || 0) + unit, sw: "sw-bar " + (bars.classes?.[hover] || bars.cls) },
            ...(line ? [{ name: line.name, value: fmtNum(line.values[hover] || 0), sw: "sw-line " + line.cls }] : []),
          ]} />
      ) : null}
      </div>
    </div>
  );
}

export interface BarRow {
  label: ReactNode;
  value: number;
  tone?: string;
  key?: string;
}

/** Horizontal bars, one per row, against the largest. */
export function BarList({ rows, max, tone = "", format }: { rows: BarRow[]; max?: number; tone?: string; format?: (v: number) => string }) {
  const { fmtNum } = useLocale();
  const top = max || Math.max(1, ...rows.map((r) => r.value));
  const f = format || fmtNum;
  return (
    <div className="barlist">
      {rows.map((r, k) => (
        <div key={r.key ?? k} className="bl-row">
          <div className="bl-label">{r.label}</div>
          <div className="bl-track">
            <div className={("bl-fill " + (r.tone || tone)).trim()} style={{ width: Math.max(r.value > 0 ? 1.5 : 0, (r.value / top) * 100) + "%" }} />
          </div>
          <div className="bl-value">{f(r.value)}</div>
        </div>
      ))}
    </div>
  );
}

export interface Stack {
  name: string;
  /** One value per column (≥ 0). */
  values: number[];
  /** A palette class: p1 … p8. */
  cls: string;
}

/**
 * Columns stacked above the zero line (`up`, e.g. coins created by source)
 * and below it (`down`, coins spent by sink), with a line (the net) and a
 * tip per column listing every part.
 */
export function StackChart({ labels, titles, up, down = [], line, every = 5, height = 260, width = 960, format }: {
  labels: string[];
  titles: string[];
  up: Stack[];
  down?: Stack[];
  line?: { name: string; values: number[] };
  every?: number;
  height?: number;
  width?: number;
  format?: (v: number) => string;
}) {
  const { fmtNum } = useLocale();
  const fmt = format || ((v: number) => fmtNum(Math.round(v)));
  const n = labels.length;
  const sum = (stacks: Stack[], k: number) => stacks.reduce((a, s) => a + (s.values[k] || 0), 0);
  const maxUp = niceMax(Math.max(0, ...labels.map((_, k) => sum(up, k)), ...(line ? line.values : [])));
  const maxDown = down.length ? niceMax(Math.max(0, ...labels.map((_, k) => sum(down, k)), ...(line ? line.values.map((v) => -v) : []))) : 0;
  const { box, W, H } = useChartSize(width, height);
  const left = 56;
  const right = 12;
  const top = 10;
  const bottom = every ? 24 : 8;
  const plot = H - top - bottom;
  const zero = top + (plot * maxUp) / (maxUp + maxDown || 1);
  const scale = plot / (maxUp + maxDown || 1);
  const step = (W - left - right) / Math.max(1, n);
  const x = (k: number) => left + step * k + step / 2;
  const bw = Math.max(1.5, step * 0.66);
  const y = (v: number) => zero - v * scale;
  // The zero line and the ends first; a half way only where it doesn't run
  // into another (a small side under a large one).
  const ticks: number[] = [];
  for (const v of [0, maxUp, ...(maxDown ? [-maxDown] : []), maxUp / 2, ...(maxDown ? [-maxDown / 2] : [])]) {
    if (ticks.every((u) => Math.abs((u - v) * scale) >= 14)) ticks.push(v);
  }
  const shown = tickIndexes(labels, every, step);
  const { hover, bind, clear } = useHover();
  return (
    <div className="chart-wrap" ref={box} onPointerLeave={clear}>
      <div className="legend">
        {[...up, ...down].map((s) => (
          <span key={s.name + s.cls} className="key"><i className={"sw-bar " + s.cls} />{s.name}</span>
        ))}
        {line ? <span className="key"><i className="sw-line c-ink" />{line.name}</span> : null}
      </div>
      <div className="chart-plot">
      <svg viewBox={`0 0 ${W} ${H}`} className={"chart" + (hover !== null ? " hovering" : "")} role="img" aria-label={[...up, ...down].map((s) => s.name).join(", ")}>
        {hover !== null ? <rect x={left + step * hover} y={top} width={step} height={plot} className="band" /> : null}
        {ticks.map((v) => (
          <g key={v}>
            <line x1={left} x2={W - right} y1={y(v)} y2={y(v)} className={"grid-line" + (v === 0 ? " zero" : "")} />
            <text x={left - 8} y={y(v) + 4} className="axis" textAnchor="end">{fmt(v)}</text>
          </g>
        ))}
        {labels.map((_, k) => {
          let acc = 0;
          const ups = up.map((s) => {
            const v = s.values[k] || 0;
            const r = v > 0 ? <rect key={s.cls + "u"} x={x(k) - bw / 2} y={y(acc + v)} width={bw} height={Math.max(0.5, v * scale)} className={"col " + s.cls + (hover === k ? " on" : "")} /> : null;
            acc += v;
            return r;
          });
          let dacc = 0;
          const downs = down.map((s) => {
            const v = s.values[k] || 0;
            const r = v > 0 ? <rect key={s.cls + "d"} x={x(k) - bw / 2} y={y(-dacc)} width={bw} height={Math.max(0.5, v * scale)} className={"col " + s.cls + (hover === k ? " on" : "")} /> : null;
            dacc += v;
            return r;
          });
          return <g key={k}>{ups}{downs}</g>;
        })}
        {line ? <polyline points={line.values.map((v, k) => x(k).toFixed(1) + "," + y(v).toFixed(1)).join(" ")} className="line c-ink" /> : null}
        {labels.map((l, k) => (shown.has(k) ? <text key={k} x={x(k)} y={H - 6} className="axis" textAnchor="middle">{l}</text> : null))}
        {labels.map((_, k) => <rect key={"h" + k} x={left + step * k} y={top} width={step} height={plot} className="hit" {...bind(k)} />)}
      </svg>
      {hover !== null ? (
        <ChartTip x={x(hover)} W={W} y={y(sum(up, hover))}
          title={titles[hover] || labels[hover]}
          rows={[
            ...up.filter((s) => s.values[hover]).map((s) => ({ name: s.name, value: "+" + fmt(s.values[hover] || 0), sw: "sw-bar " + s.cls })),
            ...down.filter((s) => s.values[hover]).map((s) => ({ name: s.name, value: "−" + fmt(s.values[hover] || 0), sw: "sw-bar " + s.cls })),
            ...(line ? [{ name: line.name, value: fmt(line.values[hover] || 0), sw: "sw-line c-ink" }] : []),
          ]} />
      ) : null}
      </div>
    </div>
  );
}

/** A line over evenly spaced points (a total over time), with its area. */
export function LineChart({ labels, titles, values, name, every = 5, height = 180, width = 960, format }: {
  labels: string[];
  titles: string[];
  values: number[];
  name: string;
  every?: number;
  height?: number;
  width?: number;
  format?: (v: number) => string;
}) {
  const { fmtNum } = useLocale();
  const fmt = format || ((v: number) => fmtNum(Math.round(v)));
  const { box, W, H } = useChartSize(width, height);
  const left = 64;
  const right = 12;
  const top = 10;
  const bottom = every ? 24 : 8;
  const lo0 = Math.min(...values, 0);
  const hi0 = Math.max(...values, 1);
  // Not from zero: the changes of a large total show.
  const pad = (hi0 - lo0) * 0.1 || hi0 * 0.05 || 1;
  const lo = Math.max(0, Math.min(...values) - pad);
  const hi = Math.max(...values) + pad;
  const n = values.length;
  const step = (W - left - right) / Math.max(1, n - 1);
  const x = (k: number) => left + step * k;
  const y = (v: number) => top + (H - top - bottom) * (1 - (v - lo) / (hi - lo || 1));
  const pts = values.map((v, k) => x(k).toFixed(1) + "," + y(v).toFixed(1)).join(" ");
  const shown = tickIndexes(labels, every, step);
  const { hover, bind, clear } = useHover();
  return (
    <div className="chart-wrap" ref={box} onPointerLeave={clear}>
      <div className="chart-plot">
      <svg viewBox={`0 0 ${W} ${H}`} className="chart" role="img" aria-label={name}>
        <defs>
          <linearGradient id="area-accent" x1="0" x2="0" y1="0" y2="1" className="grad-accent">
            <stop offset="0" stopOpacity=".28" />
            <stop offset="1" stopOpacity="0" />
          </linearGradient>
        </defs>
        {[hi, (hi + lo) / 2, lo].map((v, k) => (
          <g key={v}>
            <line x1={left} x2={W - right} y1={y(v)} y2={y(v)} className={"grid-line" + (k === 2 ? " base" : "")} />
            <text x={left - 8} y={y(v) + 4} className="axis" textAnchor="end">{fmt(v)}</text>
          </g>
        ))}
        {n > 1 ? <polygon points={`${x(0)},${y(lo)} ${pts} ${x(n - 1)},${y(lo)}`} className="area c-accent" /> : null}
        <polyline points={pts} className="stroke c-accent" />
        {labels.map((l, k) => (shown.has(k) ? <text key={k} x={x(k)} y={H - 6} className="axis" textAnchor="middle">{l}</text> : null))}
        {hover !== null ? (
          <>
            <line x1={x(hover)} x2={x(hover)} y1={top} y2={H - bottom} className="cross" />
            <circle cx={x(hover)} cy={y(values[hover])} r={4} className="dot c-accent" />
          </>
        ) : null}
        {values.map((_, k) => (
          <rect key={k} x={x(k) - step / 2} y={top} width={step} height={H - top - bottom} className="hit" {...bind(k)} />
        ))}
      </svg>
      {hover !== null ? (
        <ChartTip x={x(hover)} W={W} y={y(values[hover])} title={titles[hover] || labels[hover]}
          rows={[{ name, value: fmt(values[hover]), sw: "sw-line c-accent" }]} />
      ) : null}
      </div>
    </div>
  );
}

/** A small line of a series (a KPI's last days), with its area; no axes. */
export function Sparkline({ values, tone = "", height = 30, label }: { values: number[]; tone?: string; height?: number; label?: string }) {
  if (values.length < 2) return null;
  const W = 120;
  const H = height;
  const lo = Math.min(...values);
  const hi = Math.max(...values);
  const x = (k: number) => (k / (values.length - 1)) * W;
  const y = (v: number) => 2 + (H - 4) * (1 - (v - lo) / (hi - lo || 1));
  const pts = values.map((v, k) => x(k).toFixed(1) + "," + y(v).toFixed(1)).join(" ");
  return (
    <svg className={("spark " + tone).trim()} viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
      <polygon points={`0,${H} ${pts} ${W},${H}`} className="spark-area" />
      <polyline points={pts} className="spark-line" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

export interface DonutPart {
  key: string;
  label: ReactNode;
  value: number;
  /** Its colour of the palette (p1…p8): a thing keeps its colour on every
   * chart, whatever its rank; else by rank. */
  cls?: string;
}

/** Shares of a whole as a ring, the total in its middle, a legend beside it
 * with each part's number and share. */
export function Donut({ parts, total, totalLabel, format, empty, className = "" }: {
  parts: DonutPart[];
  total?: number;
  totalLabel?: string;
  format?: (v: number) => string;
  /** Said in the legend when every part is zero. */
  empty?: ReactNode;
  className?: string;
}) {
  const { fmtNum, fmtPct } = useLocale();
  const f = format || fmtNum;
  const sum = total ?? parts.reduce((a, p) => a + p.value, 0);
  const R = 52;
  const C = 2 * Math.PI * R;
  let acc = 0;
  const shown = parts.filter((p) => p.value > 0);
  const colour = (p: DonutPart, k: number) => p.cls ?? "p" + ((k % 8) + 1);
  return (
    <div className={("donut " + className).trim()}>
      <svg viewBox="0 0 128 128" role="img" aria-label={shown.map((p) => (typeof p.label === "string" ? p.label : p.key) + " " + f(p.value)).join(", ")}>
        <circle cx={64} cy={64} r={R} className="donut-track" strokeWidth={14} />
        {sum > 0
          ? shown.map((p, k) => {
              const len = (p.value / sum) * C;
              const gap = shown.length > 1 ? Math.min(2, len / 3) : 0;
              const el = (
                <circle key={p.key} cx={64} cy={64} r={R} strokeWidth={14} className={"donut-seg " + colour(p, k)}
                  strokeDasharray={`${Math.max(0, len - gap)} ${C}`} strokeDashoffset={-acc} transform="rotate(-90 64 64)" />
              );
              acc += len;
              return el;
            })
          : null}
        <text x={64} y={64} textAnchor="middle" className="donut-total">{f(sum)}</text>
        {totalLabel ? <text x={64} y={80} textAnchor="middle" className="donut-label">{totalLabel}</text> : null}
      </svg>
      <div className="donut-legend">
        {!shown.length && empty ? <span className="faint">{empty}</span> : null}
        {(shown.length || !empty ? parts : []).map((p, k) => (
          <div key={p.key} className="dl-row">
            <i className={colour(p, shown.indexOf(p) >= 0 ? shown.indexOf(p) : k)} />
            <span className="ellipsis">{p.label}</span>
            <b>{f(p.value)}</b>
            <span className="faint">{sum > 0 ? fmtPct((p.value * 100) / sum) : "—"}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

/** A grid of shades (rows × columns), each cell with its tip. */
export function Heatmap({ rows, cols, value, tip, level, label }: {
  rows: { key: number; label: string }[];
  cols: { key: number; label: string }[];
  value: (r: number, c: number) => string;
  tip: (r: number, c: number) => string;
  level: (r: number, c: number) => number;
  label: string;
}) {
  return (
    <div className="table-wrap">
      <table className="heatmap" aria-label={label}>
        <thead>
          <tr>
            <th />
            {cols.map((c) => <th key={c.key} scope="col">{c.label}</th>)}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.key}>
              <th scope="row">{r.label}</th>
              {cols.map((c) => (
                <td key={c.key} className={"hm l" + level(r.key, c.key)} title={tip(r.key, c.key)}>{value(r.key, c.key)}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
