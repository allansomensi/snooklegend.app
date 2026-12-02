"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import { useLocale } from "../providers/locale";
import { ChartTip, type TipRow } from "./charts";
import { Flag } from "./bits";

/** The map's outlines (src/admin/lib/world-map.json, made by
 * scripts/make-world-map.mjs): [path, x, y, small] by ISO code. */
interface WorldData {
  width: number;
  height: number;
  countries: Record<string, [string, number, number, number]>;
}

// Read once, on the first map shown (a separate file of the build: the
// pages without a map don't load it).
let loading: Promise<WorldData> | null = null;
function loadWorld(): Promise<WorldData> {
  loading ??= import("@/admin/lib/world-map.json").then((m) => (m.default ?? m) as unknown as WorldData);
  return loading;
}

/** The step of shade (0–5) of `v` against the largest: by its square root,
 * so a few large countries don't leave every other one blank. */
export function shadeLevel(v: number, max: number): number {
  if (!(v > 0) || !(max > 0)) return 0;
  return Math.min(5, Math.max(1, Math.ceil(Math.sqrt(v / max) * 5)));
}

/**
 * The world, each country shaded by a number (`values`, by ISO code).
 * Hovering a country shows its name and the numbers of `tip`; a click
 * chooses it (`onSelect`, again to let it go). Small countries with a
 * number are drawn as dots. The map is a picture for the eye: the same
 * numbers are always in a list beside it (keyboards, screen readers).
 */
export function WorldMap({ values, label, format, selected, onSelect, tip }: {
  values: Record<string, number>;
  /** What the numbers are ("Players"). */
  label: string;
  format?: (v: number) => string;
  selected?: string | null;
  onSelect?: (code: string | null) => void;
  /** More lines for a country's tip. */
  tip?: (code: string) => TipRow[];
}) {
  const { fmtNum, countryName, t } = useLocale();
  const f = format || fmtNum;
  const [world, setWorld] = useState<WorldData | null>(null);
  const [hover, setHover] = useState<string | null>(null);
  useEffect(() => {
    let live = true;
    void loadWorld().then((w) => live && setWorld(w));
    return () => {
      live = false;
    };
  }, []);
  const max = useMemo(() => Math.max(0, ...Object.values(values)), [values]);
  if (!world) return <div className="skeleton wmap-loading" aria-hidden />;
  const entries = Object.entries(world.countries);
  const pick = (code: string) => {
    if (!onSelect || !(values[code] > 0)) return;
    onSelect(selected === code ? null : code);
  };
  const shown = hover ? world.countries[hover] : null;
  const total = Object.values(values).reduce((a, v) => a + v, 0);
  return (
    <div className={"wmap" + (selected ? " dimmed" : "")} onPointerLeave={() => setHover(null)}>
      <svg viewBox={`0 0 ${world.width} ${world.height}`} role="img" aria-label={label}>
        {entries.map(([code, [d]]) => {
          const v = values[code] || 0;
          const cls = "wm-land l" + shadeLevel(v, max) + (v > 0 ? " has" : "") + (hover === code ? " hover" : "") + (selected === code ? " sel" : "");
          return <path key={code} d={d} className={cls} onPointerEnter={() => setHover(code)} onClick={() => pick(code)} />;
        })}
        {entries
          .filter(([code, [, , , small]]) => small && values[code] > 0)
          .map(([code, [, x, y]]) => (
            <circle key={"d" + code} cx={x} cy={y} r={4.5} className={"wm-dot" + (hover === code ? " hover" : "") + (selected === code ? " sel" : "")}
              onPointerEnter={() => setHover(code)} onClick={() => pick(code)} />
          ))}
      </svg>
      {hover && shown ? (
        <ChartTip x={shown[1]} W={world.width} y={(shown[2] / world.height) * 100 + "%"}
          title={<span className="row" style={{ gap: 7 }}><Flag code={hover} />{countryName(hover)}</span>}
          rows={[
            { name: label, value: f(values[hover] || 0) + (total > 0 && values[hover] ? " · " + Math.round(((values[hover] || 0) * 1000) / total) / 10 + "%" : "") },
            ...(tip ? tip(hover) : []),
          ]} />
      ) : null}
      <span className="sr-only">{t("The same numbers are in the list beside the map.")}</span>
    </div>
  );
}

/** The map's key: none, then the five shades, with the largest number. */
export function WorldMapLegend({ max, format, children }: { max: number; format?: (v: number) => string; children?: ReactNode }) {
  const { fmtNum, t } = useLocale();
  const f = format || fmtNum;
  return (
    <div className="wmap-legend">
      <span>{t("None")}</span>
      <span className="steps" aria-hidden>
        <i />
        <i className="l1" />
        <i className="l2" />
        <i className="l3" />
        <i className="l4" />
        <i className="l5" />
      </span>
      <span>{f(max)}</span>
      {children}
    </div>
  );
}
