"use client";

// What the operations pages share: a start and an end with quick picks, a
// running thing's progress, a status badge, a scheduled thing's card, the
// table of past ones, and a titled section of cards.
import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { fromLocalInput, nextAt, toLocalInput, zoneLabel } from "@/admin/components/events/event-words";
import { useLocale } from "@/admin/components/providers/locale";
import { Badge, Card, DataTable, PersonLink } from "@/admin/components/ui/bits";
import { msg } from "@/admin/i18n";
import "@/admin/styles/ops.css";

export const STATUS: Record<string, [string, string]> = {
  live: [msg("Running"), "success dot"],
  open: [msg("Open"), "success dot"],
  scheduled: [msg("Scheduled"), "info"],
  coming: [msg("Coming"), "info"],
  due: [msg("Starting now"), "warning dot"],
  started: [msg("Under way"), "warning dot"],
  ended: [msg("Ended"), ""],
  cancelled: [msg("Called off"), "danger"],
  registering: [msg("Signing up"), "warning dot"],
  running: [msg("Running"), "success dot"],
  finished: [msg("Finished"), ""],
  done: [msg("Done"), "success"],
};

export function StatusBadge({ status }: { status: string }) {
  const { t } = useLocale();
  const [label, tone] = STATUS[status] || [status, ""];
  return <Badge kind={tone}>{t(label)}</Badge>;
}

/** Running now (a boost, a sale, an open auction, a tournament under way). */
const isLive = (s: string) => s === "live" || s === "open" || s === "running";
/** Over (ended, finished or called off). */
const isOver = (s: string) => s === "ended" || s === "cancelled" || s === "finished";

export const minuteNow = () => Math.floor(Date.now() / 60000) * 60;
const secs = (d: Date) => Math.floor(d.getTime() / 1000);

/** The usual starts and ends: now for a day, this weekend, the next 7 days. */
export function useQuickRanges(): [string, () => [number, number]][] {
  const { t } = useLocale();
  return [
    [t("Now, for 24 hours"), () => [minuteNow(), minuteNow() + 86400]],
    [t("This weekend"), () => {
      const day = new Date().getDay();
      const from = day === 6 || day === 0 ? minuteNow() : secs(nextAt(6, 0, 0));
      return [from, secs(nextAt(1, 0, 0, new Date(from * 1000)))];
    }],
    [t("The next 7 days"), () => [minuteNow(), minuteNow() + 7 * 86400]],
  ];
}

/** Two datetime fields (the viewer's time zone) and quick picks. */
export function RangeFields({ starts, ends, onChange, presets, idPrefix, invalid }: {
  starts: string;
  ends: string;
  onChange: (starts: string, ends: string) => void;
  presets?: [string, () => [number, number]][];
  idPrefix: string;
  /** The fields are what is wrong (shown red). */
  invalid?: boolean;
}) {
  const { t, tf, fmtDuration } = useLocale();
  const a = fromLocalInput(starts);
  const b = fromLocalInput(ends);
  const cls = "input" + (invalid ? " invalid" : "");
  return (
    <div className="ops-range">
      <div className="ops-range-head">
        <span className="label">{t("When")}</span>
        {presets?.length ? (
          <div className="chips" role="group" aria-label={t("Quick picks")}>
            {presets.map(([label, go]) => {
              const [x, y] = go();
              const on = a === x && b === y;
              return (
                <button key={label} type="button" className={"chip" + (on ? " on" : "")} aria-pressed={on}
                  onClick={() => onChange(toLocalInput(x), toLocalInput(y))}>{label}</button>
              );
            })}
          </div>
        ) : null}
      </div>
      <div className="grid-2">
        <div className="field">
          <label className="label" htmlFor={idPrefix + "-s"}>{t("Starts")}</label>
          <input id={idPrefix + "-s"} className={cls} type="datetime-local" value={starts} onChange={(e) => onChange(e.target.value, ends)} />
        </div>
        <div className="field">
          <label className="label" htmlFor={idPrefix + "-e"}>{t("Ends")}</label>
          <input id={idPrefix + "-e"} className={cls} type="datetime-local" value={ends} onChange={(e) => onChange(starts, e.target.value)} />
        </div>
      </div>
      <div className="hint">
        {a && b && b > a ? tf("Lasts {length}.", { length: fmtDuration(b - a) }) + " " : null}
        {tf("Times in your time zone ({zone}).", { zone: zoneLabel() })}
      </div>
    </div>
  );
}

/** How far a running thing is, as a bar and a percentage. */
export function Progress({ from, to, now, tone = "", label }: { from: number; to: number; now: number; tone?: string; label: string }) {
  const { fmtPct } = useLocale();
  const p = Math.max(0, Math.min(100, ((now - from) * 100) / Math.max(1, to - from)));
  return (
    <div className="ops-progress">
      <div className={("ops-bar " + tone).trim()} role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(p)} aria-label={label}>
        <i style={{ width: Math.max(1, p) + "%" }} />
      </div>
      <span className="ops-progress-pct">{fmtPct(p, 0)}</span>
    </div>
  );
}

/** When a scheduled thing starts or ends, in words. */
export function useWhen() {
  const { tf, ago } = useLocale();
  return (status: string, starts: number, ends: number, cancelled?: number | null): string =>
    status === "live" || status === "open" || status === "running" ? tf("ends {when}", { when: ago(ends) })
      : status === "scheduled" || status === "coming" || status === "registering" ? tf("starts {when}", { when: ago(starts) })
        : status === "cancelled" ? tf("called off {when}", { when: ago(cancelled) })
          : tf("ended {when}", { when: ago(ends) });
}

/** A titled list of cards, or an empty card. */
export function Section({ title, sub, empty, children, count, action }: {
  title: string;
  sub?: string | null;
  empty: ReactNode;
  children: ReactNode[];
  count?: number;
  /** A button or a link on the right of the title. */
  action?: ReactNode;
}) {
  const { fmtNum } = useLocale();
  return (
    <section className="section ops-section">
      <div className="section-head">
        <div className="ops-section-title">
          <h2>{title}</h2>
          {count !== undefined ? <span className="ops-count">{fmtNum(count)}</span> : null}
          {sub ? <span className="sub">{sub}</span> : null}
        </div>
        {action}
      </div>
      {children.length ? <div className="stack">{children}</div> : empty}
    </section>
  );
}

/** A card that says there's nothing, with a way to make one (administrators). */
export function EmptyCard({ icon: Icon, title, text, action }: { icon: LucideIcon; title: string; text?: string | null; action?: ReactNode }) {
  return (
    <Card>
      <div className="empty-state compact ops-empty">
        <div className="empty-icon">
          <Icon className="icon" aria-hidden />
        </div>
        <b>{title}</b>
        {text ? <span>{text}</span> : null}
        {action ? <div className="ops-empty-action">{action}</div> : null}
      </div>
    </Card>
  );
}

/** A thing's icon on its tone (an event's kind, a sale, an auction). */
export function OpsIcon({ icon: Icon, tone = "", size = "" }: { icon: LucideIcon; tone?: string; size?: "" | "sm" }) {
  return (
    <span className={["ops-icon", tone, size].filter(Boolean).join(" ")} aria-hidden>
      <Icon className="icon" />
    </span>
  );
}

/** A date and time, short: "11 Dec, 20:00" (the year when not this one's). */
export function useShortDate() {
  const { lang } = useLocale();
  const year = new Date().getFullYear();
  const short = new Intl.DateTimeFormat(lang, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
  const long = new Intl.DateTimeFormat(lang, { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
  return (s?: number | null) => {
    if (!s) return "—";
    const d = new Date(s * 1000);
    return (d.getFullYear() === year ? short : long).format(d);
  };
}

/**
 * A thing with a start and an end (an event, a promotion, a tournament or
 * an auction to come): its icon, title and status, what it does (and
 * `children` under it: items, figures); when it starts and ends, with how
 * far it is when running; who scheduled it, and its actions.
 */
export function ScheduleCard({ icon, tone = "", title, what, status, starts, ends, now, cancelledAt, by, at, actions, children, progressTone }: {
  icon: LucideIcon;
  tone?: string;
  title: ReactNode;
  what?: ReactNode;
  status: string;
  starts: number;
  ends: number;
  now: number;
  cancelledAt?: number | null;
  /** Who scheduled it, and when. */
  by?: string | null;
  at?: number | null;
  actions?: ReactNode;
  children?: ReactNode;
  progressTone?: string;
}) {
  const { t, tf, fmtDate, fmtDuration, ago } = useLocale();
  const short = useShortDate();
  const when = useWhen();
  const live = isLive(status);
  const over = isOver(status);
  return (
    <article className={"card ops-card" + (over ? " over" : "")}>
      <div className="ops-card-main">
        <div className="ops-card-head">
          <OpsIcon icon={icon} tone={tone} />
          <div className="ops-card-title">
            <div className="ops-card-name">
              <h3>{title}</h3>
              <StatusBadge status={status} />
            </div>
            {what ? <div className="ops-card-what">{what}</div> : null}
            {children ? <div className="ops-card-body">{children}</div> : null}
          </div>
        </div>
        <div className="ops-when">
          <div className="ops-when-cells">
            <div>
              <span>{t("Starts")}</span>
              <b className="num" title={fmtDate(starts)}>{short(starts)}</b>
              <small className={!live && !over ? "hot info" : ""}>{ago(starts)}</small>
            </div>
            <div>
              <span>{t("Ends")}</span>
              <b className="num" title={fmtDate(ends)}>{short(ends)}</b>
              <small className={live ? "hot success" : ""}>{ago(ends)}</small>
            </div>
            <div>
              <span>{t("Length")}</span>
              <b className="num">{fmtDuration(ends - starts)}</b>
              {status === "cancelled" ? <small>{tf("called off {when}", { when: ago(cancelledAt) })}</small> : null}
            </div>
          </div>
          {live ? <Progress from={starts} to={ends} now={now} tone={progressTone || tone} label={when(status, starts, ends)} /> : null}
        </div>
      </div>
      {by || actions ? (
        <div className="ops-card-foot">
          <span>{by ? (at ? tf("Scheduled by {name}, {when}", { name: by, when: ago(at) }) : by) : null}</span>
          {actions ? <div className="ops-card-actions">{actions}</div> : null}
        </div>
      ) : null}
    </article>
  );
}

/** A past thing in the table of history. */
export interface PastRow {
  key: string | number;
  icon: LucideIcon;
  tone?: string;
  title: ReactNode;
  what?: ReactNode;
  starts: number;
  ends: number;
  status: string;
  cancelledAt?: number | null;
  by?: string | null;
}

/** Things that ended or were called off, a line each. */
export function PastTable({ rows, label }: { rows: PastRow[]; label: string }) {
  const { t, fmtDate, fmtDuration } = useLocale();
  const short = useShortDate();
  return (
    <Card>
      <DataTable headers={[label, t("When"), { label: t("Length"), cls: "num" }, t("Status"), t("Scheduled by")]}>
        {rows.map((r) => (
          <tr key={r.key} className={r.status === "cancelled" ? "ops-row-off" : ""}>
            <td>
              <span className="ops-past-title">
                <OpsIcon icon={r.icon} tone={r.tone} size="sm" />
                <span className="ops-past-text">
                  <b>{r.title}</b>
                  {r.what ? <span className="faint">{r.what}</span> : null}
                </span>
              </span>
            </td>
            <td className="nowrap" title={fmtDate(r.starts) + " → " + fmtDate(r.ends)}><span className="num">{short(r.starts)}</span></td>
            <td className="nowrap num">{fmtDuration(r.ends - r.starts)}</td>
            <td><StatusBadge status={r.status} /></td>
            <td>{r.by ? <PersonLink name={r.by} /> : <span className="faint">—</span>}</td>
          </tr>
        ))}
      </DataTable>
    </Card>
  );
}
