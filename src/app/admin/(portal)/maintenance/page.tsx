"use client";

import { BellRing, CalendarClock, Check, Eye, MessageSquareText, Power, RefreshCw, Timer, Wrench, X, type LucideIcon } from "lucide-react";
import { useEffect, useId, useState } from "react";
import { fromLocalInput, toLocalInput, zoneLabel } from "@/admin/components/events/event-words";
import { OpsIcon, StatusBadge, useShortDate } from "@/admin/components/ops/schedule";
import { useRefresh } from "@/admin/components/providers";
import { useDialogs } from "@/admin/components/providers/dialogs";
import { useLocale } from "@/admin/components/providers/locale";
import { useToasts } from "@/admin/components/providers/toasts";
import { AlertBox, Btn, Card, CardHead, DataTable, Empty, PageHead, PersonLink, Segmented, Spinner, Updated, useBusy } from "@/admin/components/ui/bits";
import { Loaded, updatedAt } from "@/admin/components/ui/loaded";
import { Modal } from "@/admin/components/ui/modal";
import { api, seg } from "@/admin/lib/api";
import { charCount } from "@/admin/lib/format";
import { useApi, useIsAdmin } from "@/admin/lib/hooks";
import { countdownParts } from "@/admin/lib/ops";
import type { Maintenance, Maintenances } from "@/admin/lib/types";
import "@/admin/styles/ops.css";

/** A stop that started a while ago (its expected length and an hour more):
 * it is done (the server keeps it "started"). */
const over = (m: Maintenance, now: number) => m.status === "started" && (m.started_at || m.at) + m.minutes * 60 + 3600 < now;

export default function MaintenancePage() {
  const { t } = useLocale();
  const admin = useIsAdmin();
  const dialogs = useDialogs();
  const q = useApi<Maintenances>("/maintenance", { refetchInterval: 15000 });
  return (
    <Loaded queries={[q]}>
      {(d) => {
        const planned = d.maintenance.find((m) => m.status === "scheduled" || m.status === "due" || (m.status === "started" && !over(m, d.now)));
        const past = d.maintenance.filter((m) => m !== planned);
        const plan = () => dialogs.open((close) => <PlanDialog d={d} onClose={close} />);
        const planBtn = admin && !planned ? <Btn label={t("Plan a stop")} kind="primary" icon={Wrench} onClick={plan} /> : null;
        return (
          <div>
            <PageHead title={t("Maintenance")} sub={t("A planned stop: players get a countdown, no new games start, the games in progress finish, the server restarts")}>
              <Updated at={updatedAt(q)} onRefresh={() => void q.refetch()} />
              {planBtn}
            </PageHead>
            {d.draining ? (
              <div className="ops-lead">
                <AlertBox tone="warning" title={t("The server is restarting")} text={t("No new games start; the games in progress move to the next server.")} />
              </div>
            ) : null}
            <div className="grid-main-side">
              {planned ? <Planned m={planned} d={d} /> : (
                <Card className="ops-fill">
                  <div className="empty-state ops-empty">
                    <div className="empty-icon"><Power className="icon" aria-hidden /></div>
                    <b>{t("No maintenance planned")}</b>
                    <span>{admin ? t("Plan one to restart the server without cutting games short: players are warned well before.") : t("Only administrators plan one.")}</span>
                    {planBtn ? <div className="ops-empty-action">{planBtn}</div> : null}
                  </div>
                </Card>
              )}
              <Card>
                <CardHead title={t("How a planned stop goes")} icon={CalendarClock} />
                <div className="card-body">
                  <StopSteps m={planned} notices={d.notices_minutes} />
                </div>
              </Card>
            </div>
            <section className="section">
              <div className="section-head">
                <div className="ops-section-title"><h2>{t("Before")}</h2><span className="sub">{t("The latest 50")}</span></div>
              </div>
              <Card>
                {past.length ? (
                  <DataTable headers={[t("When"), { label: t("Length"), cls: "num" }, t("Message"), t("Status"), t("Planned by")]}>
                    {past.map((m) => <PastRow key={m.id} m={m} />)}
                  </DataTable>
                ) : (
                  <Empty icon={CalendarClock} title={t("None yet")} text={t("Stops planned here are kept in this list.")} compact />
                )}
              </Card>
            </section>
          </div>
        );
      }}
    </Loaded>
  );
}

function PastRow({ m }: { m: Maintenance }) {
  const { fmtDate, fmtMinutes } = useLocale();
  const short = useShortDate();
  return (
    <tr className={m.status === "cancelled" ? "ops-row-off" : ""}>
      <td className="nowrap">
        <span className="ops-past-title">
          <OpsIcon icon={m.status === "cancelled" ? X : Power} tone={m.status === "cancelled" ? "" : "success"} size="sm" />
          <span className="ops-past-text"><b className="num" title={fmtDate(m.at)}>{short(m.at)}</b></span>
        </span>
      </td>
      <td className="num">{fmtMinutes(m.minutes)}</td>
      <td className="wrap">{m.message || <span className="faint">—</span>}</td>
      <td><StatusBadge status={m.status === "started" ? "done" : m.status} /></td>
      <td><PersonLink name={m.created_by} /></td>
    </tr>
  );
}

/** Seconds from now to `at`, kept current every second. */
function useCountdown(at: number) {
  const [now, setNow] = useState(() => Date.now() / 1000);
  useEffect(() => {
    const h = setInterval(() => setNow(Date.now() / 1000), 1000);
    return () => clearInterval(h);
  }, []);
  return at - now;
}

/** What happens, step by step; with a stop planned, how far it is. */
function StopSteps({ m, notices }: { m?: Maintenance; notices: number[] }) {
  const { t, tf } = useLocale();
  // 0: nothing planned; 1: planned (the banner is up, notices to come); 2: the time came; 3: restarting.
  const at = !m ? 0 : m.status === "scheduled" ? 1 : m.status === "due" ? 2 : 3;
  const steps: [LucideIcon, string, string][] = [
    [BellRing, t("Every player gets a banner"), t("With the countdown, as soon as it is planned.")],
    [MessageSquareText, t("Lounge notices"), tf("{list} minutes before.", { list: notices.join(", ") })],
    [Timer, t("No new games start"), t("The games in progress finish first.")],
    [RefreshCw, t("The server restarts"), t("Players connect again by themselves.")],
  ];
  return (
    <ol className="ops-steps">
      {steps.map(([Icon, title, text], k) => {
        // Step k is done once the stop is past it, current while in it.
        const state = !at ? "" : k === 0 || k < at ? "done" : k === at ? "now" : "";
        return (
          <li key={k} className={state}>
            <span className="ops-step-dot">{state === "done" ? <Check className="icon" aria-hidden /> : <Icon className="icon" aria-hidden />}</span>
            <div>
              <b>{title}</b>
              <span>{text}</span>
            </div>
          </li>
        );
      })}
    </ol>
  );
}

function Planned({ m, d }: { m: Maintenance; d: Maintenances }) {
  const { t, tf, tn, fmtDate, fmtMinutes, fmtNum, ago } = useLocale();
  const admin = useIsAdmin();
  const dialogs = useDialogs();
  const { attempt } = useToasts();
  const refresh = useRefresh();
  const [busy, run] = useBusy();
  const left = useCountdown(m.at);
  const [days, hours, minutes, seconds] = countdownParts(left);
  const cancel = async () => {
    const ok = await dialogs.confirm({
      title: t("Call off the maintenance?"),
      text: t("The players' countdown banner goes away at once and no more lounge notices are sent."),
      confirm: t("Call it off"),
      tone: "warning",
    });
    if (ok && (await run(() => attempt(() => api("/maintenance/" + seg(m.id) + "/cancel", { method: "POST" }), t("Maintenance called off."))))) void refresh();
  };
  const started = m.status !== "scheduled";
  const pad = (n: number) => String(n).padStart(2, "0");
  return (
    <article className="card ops-card ops-maint">
      <div className="ops-card-main ops-maint-main">
        <div className="ops-card-head">
          <OpsIcon icon={Power} tone="warning" />
          <div className="ops-card-title">
            <div className="ops-card-name">
              <h3>{t("Planned stop")}</h3>
              <StatusBadge status={m.status} />
            </div>
            <div className="ops-card-what num">{fmtDate(m.at)} · {tf("for about {time}", { time: fmtMinutes(m.minutes) })}</div>
          </div>
        </div>
        <div className="ops-countdown" role="timer" aria-live="off" aria-label={t("Time left")}>
          {started ? (
            <b className="ops-countdown-now">{m.status === "due" ? t("Stopping now: no new games, the games in progress finish") : t("Under way")}</b>
          ) : (
            <>
              {days ? <span><b>{fmtNum(days)}</b><small>{t("d")}</small></span> : null}
              <span><b>{pad(hours)}</b><small>{t("h")}</small></span>
              <span><b>{pad(minutes)}</b><small>{t("min")}</small></span>
              <span><b>{pad(seconds)}</b><small>{t("s")}</small></span>
            </>
          )}
        </div>
        {m.message ? (
          <div className="ops-preview">
            <span className="ops-preview-label"><Eye className="icon" aria-hidden />{t("The message players see")}</span>
            <span>{m.message}</span>
          </div>
        ) : null}
        <div className="field">
          <span className="label">{t("Lounge notices")}</span>
          <div className="badges">
            {d.notices_minutes.map((n) => {
              const sent = left <= n * 60;
              return <span key={n} className={"badge" + (sent ? " success" : " outline")}>{sent ? <Check className="icon" aria-hidden /> : <BellRing className="icon" aria-hidden />}{tn(n, "{n} minute before", "{n} minutes before")}</span>;
            })}
          </div>
        </div>
      </div>
      <div className="ops-card-foot">
        <span>{tf("Planned by {name}", { name: m.created_by })} · {ago(m.created_at)}</span>
        {admin && m.status === "scheduled" ? (
          <div className="ops-card-actions"><Btn label={t("Call it off")} kind="sm danger-soft" icon={X} busy={busy} onClick={() => void cancel()} /></div>
        ) : null}
      </div>
    </article>
  );
}

/** The first full hour at least an hour from now: time for every lounge
 * notice (the first is an hour before). */
const nextHour = () => {
  const d = new Date(Date.now() + 3600000);
  if (d.getMinutes() || d.getSeconds() || d.getMilliseconds()) d.setHours(d.getHours() + 1, 0, 0, 0);
  return Math.floor(d.getTime() / 1000);
};

/** `n` minutes from now, to the minute. */
const inMinutes = (n: number) => Math.floor(Date.now() / 60000 + n) * 60;

/** The next `hour`:00 (local) at least 10 minutes from now. */
const nextAtHour = (hour: number) => {
  const d = new Date();
  d.setHours(hour, 0, 0, 0);
  if (d.getTime() < Date.now() + 600000) d.setDate(d.getDate() + 1);
  return Math.floor(d.getTime() / 1000);
};

function PlanDialog({ d, onClose }: { d: Maintenances; onClose: () => void }) {
  const { t, tf, fmtNum, fmtDate, fmtMinutes, ago } = useLocale();
  const dialogs = useDialogs();
  const { toast } = useToasts();
  const refresh = useRefresh();
  const uid = useId();
  const [at, setAt] = useState(() => toLocalInput(nextHour()));
  const [minutes, setMinutes] = useState(20);
  const [message, setMessage] = useState("");
  // `where`: the field at fault (null: the server's answer).
  const [error, setError] = useState<{ text: string; where: "at" | "minutes" | "message" | null } | null>(null);
  const [busy, run] = useBusy();
  const when = fromLocalInput(at);
  const n = charCount(message);
  const quick: [string, number][] = [
    [t("In 30 minutes"), inMinutes(30)],
    [t("In an hour"), inMinutes(60)],
    [t("Tonight at 3 am"), nextAtHour(3)],
  ];
  const submit = () =>
    run(async () => {
      setError(null);
      const now = Date.now() / 1000;
      if (!Number.isFinite(when) || when < now + 60) return setError({ text: t("A maintenance starts at least a minute from now."), where: "at" });
      if (when > now + 90 * 86400) return setError({ text: t("Schedule maintenance within 90 days."), where: "at" });
      if (!(minutes >= 1 && minutes <= d.limits.max_minutes)) return setError({ text: tf("From 1 to {n} minutes.", { n: fmtNum(d.limits.max_minutes) }), where: "minutes" });
      if (n > d.limits.max_message) return setError({ text: tf("“{field}” is too long.", { field: t("Message") }), where: "message" });
      const ok = await dialogs.confirm({
        title: tf("Stop the server {when}?", { when: ago(when) }),
        text: tf("{date}, for about {time}. Every player gets a countdown banner now and lounge notices before; at the time no new games start, games in progress finish and the server restarts.", { date: fmtDate(when), time: fmtMinutes(minutes) }),
        confirm: t("Plan the stop"),
        tone: "warning",
        icon: Wrench,
      });
      if (!ok) return;
      try {
        await api("/maintenance", { method: "POST", body: { at: when, minutes, message: message.trim() } });
        toast(t("Maintenance planned."));
        void refresh();
        onClose();
      } catch (e) {
        setError({ text: e instanceof Error ? e.message : String(e), where: null });
      }
    });
  return (
    <Modal title={t("Plan a stop")} icon={Wrench} tone="warning" wide onClose={onClose}
      text={t("Players are warned at once; the server restarts at the time, once the games in progress finish.")}
      onKeyDown={(e) => {
        const el = e.target as HTMLInputElement;
        if (e.key === "Enter" && el.tagName === "INPUT") {
          e.preventDefault();
          void submit();
        }
      }}
      footer={
        <>
          <button type="button" className="btn" onClick={onClose}>{t("Cancel")}</button>
          <button type="button" data-primary className="btn primary" disabled={busy} onClick={() => void submit()}>
            {busy ? <Spinner /> : <Wrench className="icon" aria-hidden />}
            {t("Plan the stop")}
          </button>
        </>
      }>
      <div className="ops-form-part">
        <div className="field">
          <div className="ops-range-head">
            <label className="label" htmlFor={uid + "-at"}>{t("When")}</label>
            <div className="chips" role="group" aria-label={t("Quick picks")}>
              {quick.map(([label, s]) => (
                <button key={label} type="button" className={"chip" + (when === s ? " on" : "")} aria-pressed={when === s} onClick={() => setAt(toLocalInput(s))}>{label}</button>
              ))}
            </div>
          </div>
          <input id={uid + "-at"} className={"input" + (error?.where === "at" ? " invalid" : "")} type="datetime-local" value={at} onChange={(e) => setAt(e.target.value)} />
          <div className="hint">
            {Number.isFinite(when) ? ago(when) + " · " : ""}
            {tf("Times in your time zone ({zone}).", { zone: zoneLabel() })}
          </div>
        </div>
        <div className="field">
          <label className="label" htmlFor={uid + "-m"}>{t("Expected length")}</label>
          <div className="ops-inline">
            <Segmented<number> name={t("Expected length")} value={minutes} onChange={setMinutes} options={[5, 10, 20, 30, 60].map((m) => [m, fmtMinutes(m)])} />
            <input id={uid + "-m"} className={"input num w-num" + (error?.where === "minutes" ? " invalid" : "")} type="number" min={1} max={d.limits.max_minutes}
              value={minutes} onChange={(e) => setMinutes(Number(e.target.value))} aria-describedby={uid + "-mh"} />
            <span className="hint" id={uid + "-mh"}>{t("minutes")}</span>
          </div>
        </div>
      </div>
      <div className="ops-form-part">
        <div className="field">
          <label className="label" htmlFor={uid + "-msg"}>
            <span>{t("Message")}<span className="faint"> · {t("optional")}</span></span>
            <span className={"counter" + (n > d.limits.max_message ? " over" : "")}>{fmtNum(n)} / {fmtNum(d.limits.max_message)}</span>
          </label>
          <input id={uid + "-msg"} className={"input" + (error?.where === "message" ? " invalid" : "")} placeholder={t("New tables")} value={message} onChange={(e) => setMessage(e.target.value)} />
          <div className="hint">{t("Shown with the countdown, as written (in one language).")}</div>
        </div>
      </div>
      <div className="ops-preview" aria-live="polite">
        <span className="ops-preview-label"><Eye className="icon" aria-hidden />{t("Players see")}</span>
        <span className="ops-preview-title">{Number.isFinite(when) ? tf("Maintenance {when}, for about {time}", { when: ago(when), time: fmtMinutes(minutes) }) : "…"}</span>
        <div className="ops-preview-lines">
          {message.trim() ? <span>{message.trim()}</span> : null}
          <span className="faint">{tf("Lounge notices {list} minutes before.", { list: d.notices_minutes.join(", ") })}</span>
        </div>
      </div>
      {error ? <AlertBox tone="danger" title={error.text} /> : null}
    </Modal>
  );
}
