"use client";

import type { ReactNode } from "react";

/**
 * A tab's heading: what it answers (a title and a line under it) on the
 * left; its controls and the time of its data on the right, wrapping under
 * the title when narrow.
 */
export function TabHead({ title, sub, children }: { title: ReactNode; sub?: ReactNode; children?: ReactNode }) {
  return (
    <div className="geo-tabhead">
      <div className="geo-tabhead-text">
        <h2>{title}</h2>
        {sub ? <div className="geo-tabhead-sub">{sub}</div> : null}
      </div>
      {children ? <div className="geo-tabhead-side">{children}</div> : null}
    </div>
  );
}

/** A share of a whole as a thin bar and its percentage, side by side (a
 * table's last column). */
export function ShareCell({ value, max, text, label }: { value: number; max: number; text: string; label?: string }) {
  const w = max > 0 ? Math.max(value > 0 ? 2 : 0, Math.min(100, (value / max) * 100)) : 0;
  return (
    <span className="geo-share">
      <span className="geo-share-bar" role="meter" aria-valuemin={0} aria-valuemax={max} aria-valuenow={value} aria-label={label}>
        <i style={{ width: w + "%" }} />
      </span>
      <span className="geo-share-pct">{text}</span>
    </span>
  );
}
