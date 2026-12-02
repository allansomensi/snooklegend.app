"use client";

import { CircleCheck, Flag, ListChecks, UsersRound, X } from "lucide-react";
import { useLocale } from "@/admin/components/providers/locale";
import { ReportCard } from "@/admin/components/report-card";
import { REPORT_REASONS, reasonLook, useReasonName } from "@/admin/components/report-reason";
import { Avatar, Btn, Card, CardHead, Empty, PageHead, Segmented, Updated } from "@/admin/components/ui/bits";
import { Loaded, updatedAt } from "@/admin/components/ui/loaded";
import { useApi, useDebouncedParam, useIsAdmin, useQueryParams } from "@/admin/lib/hooks";
import type { Overview, Report } from "@/admin/lib/types";
import "@/admin/styles/moderation.css";

type Status = "open" | "actioned" | "dismissed" | "all";

export default function ReportsPage() {
  const { t, tf, tn, fmtNum } = useLocale();
  const { get, set } = useQueryParams();
  const status = (get("status", "open") as Status) || "open";
  const reason = get("reason");
  const [who, setWho] = useDebouncedParam("q");
  const q = useApi<{ reports: Report[] }>("/reports?" + new URLSearchParams({ status }), { refetchInterval: 60000, placeholderData: (prev) => prev });
  // The open reports' count, as the bars show it (the same request, shared).
  const overview = useApi<Overview>("/overview", { refetchInterval: 60000 });
  const term = get("q").toLowerCase();
  const filtered = !!(reason || term);
  const openNow = status === "open" && q.data && !q.isPlaceholderData ? q.data.reports.length : overview.data?.stored.open_reports;

  return (
    <Loaded queries={[q]}>
      {(d) => {
        // (No inherited names: a player may be called "constructor".)
        const about: Record<string, number> = Object.create(null);
        for (const r of d.reports) about[r.target] = (about[r.target] || 0) + 1;
        const shown = d.reports.filter(
          (r) => (!reason || r.reason === reason) && (!term || r.target.toLowerCase().includes(term) || r.reporter.toLowerCase().includes(term)),
        );
        const byPlayer = (name: string) => {
          setWho(name);
          set({ q: name });
        };
        // Another status asked: the list on screen stays, faded, until it comes.
        const stale = q.isPlaceholderData;
        return (
          <div>
            <PageHead
              title={t("Reports")}
              sub={
                stale
                  ? "\u00a0"
                  : status === "open"
                    ? d.reports.length
                      ? tn(d.reports.length, "{n} report waiting for review", "{n} reports waiting for review")
                      : t("No report waits for review.")
                    : tn(d.reports.length, "{n} report", "{n} reports")
              }
            >
              <Updated at={updatedAt(q)} onRefresh={() => void q.refetch()} />
            </PageHead>
            <div className="toolbar mod-toolbar">
              <Segmented<Status>
                name={t("Status")}
                value={status}
                onChange={(v) => set({ status: v === "open" ? null : v })}
                options={[["open", t("Open"), openNow], ["actioned", t("Action taken")], ["dismissed", t("Dismissed")], ["all", t("All")]]}
              />
              <select className="select" aria-label={t("Reason")} value={reason} onChange={(e) => set({ reason: e.target.value })}>
                <option value="">{t("Every reason")}</option>
                {REPORT_REASONS.map(([v, l]) => (
                  <option key={v} value={v}>{t(l)}</option>
                ))}
              </select>
              <input className="input wide" type="search" placeholder={t("Player (reported or reporting)")} aria-label={t("Search")}
                value={who} onChange={(e) => setWho(e.target.value)} />
              {filtered ? (
                <Btn label={t("Clear the filters")} kind="ghost" icon={X} onClick={() => { setWho(""); set({ reason: null, q: null }); }} />
              ) : null}
            </div>
            <div className={"mod-triage" + (stale ? " stale" : "")} aria-busy={stale || undefined}>
              <div className="stack mod-queue">
                {filtered && d.reports.length ? (
                  <div className="mod-results" aria-live="polite">
                    {tf("{shown} of {total} shown", { shown: fmtNum(shown.length), total: fmtNum(d.reports.length) })}
                  </div>
                ) : null}
                {shown.length ? (
                  shown.map((r) => <ReportCard key={r.id} r={r} about={about[r.target]} onPlayer={term === r.target.toLowerCase() ? undefined : byPlayer} />)
                ) : (
                  <Card>
                    {status === "open" && !filtered ? (
                      <Empty icon={CircleCheck} title={t("All caught up")} text={t("Players' reports show here as they come in.")} />
                    ) : (
                      <Empty icon={Flag} title={t("No reports here")} text={filtered ? t("Try another name, or another filter.") : null} />
                    )}
                  </Card>
                )}
              </div>
              <aside className="stack mod-side" aria-label={t("Summary")}>
                {d.reports.length ? <ReasonSummary reports={d.reports} reason={reason} onReason={(v) => set({ reason: v === reason ? null : v })} /> : null}
                <MostReported about={about} current={term} onPlayer={byPlayer} />
                <HowAnswers />
              </aside>
            </div>
          </div>
        );
      }}
    </Loaded>
  );
}

/** The reports of the list by reason; a reason filters the list. */
function ReasonSummary({ reports, reason, onReason }: { reports: Report[]; reason: string; onReason: (v: string) => void }) {
  const { t, fmtNum } = useLocale();
  const reasonName = useReasonName();
  const count: Record<string, number> = Object.create(null);
  for (const r of reports) count[r.reason] = (count[r.reason] || 0) + 1;
  const max = Math.max(1, ...Object.values(count));
  const known = REPORT_REASONS.map(([v]) => v);
  const rows = [...known, ...Object.keys(count).filter((k) => !known.includes(k))].filter((k) => count[k]);
  return (
    <Card>
      <CardHead title={t("By reason")} icon={ListChecks} />
      <ul className="mod-facets">
        {rows.map((k) => {
          const [tone, Icon] = reasonLook(k);
          return (
            <li key={k}>
              <button type="button" className={"mod-facet" + (reason === k ? " on" : "")} aria-pressed={reason === k} onClick={() => onReason(k)}>
                <span className={"mod-facet-icon " + tone} aria-hidden>
                  <Icon className="icon" />
                </span>
                <span className="mod-facet-main">
                  <span className="mod-facet-label">
                    <span className="ellipsis">{reasonName(k)}</span>
                    <b className="num">{fmtNum(count[k])}</b>
                  </span>
                  <span className={("meter " + tone).trim()} aria-hidden>
                    <i style={{ width: (count[k] / max) * 100 + "%" }} />
                  </span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}

/** The players reported more than once in the list (a pattern, not a
 * one-off), the most first: one of them filters it. None: no card. */
function MostReported({ about, current, onPlayer }: { about: Record<string, number>; current: string; onPlayer: (name: string) => void }) {
  const { t, tf, fmtNum } = useLocale();
  const top = Object.keys(about)
    .filter((name) => about[name] > 1)
    .sort((a, b) => about[b] - about[a] || a.localeCompare(b))
    .slice(0, 5);
  if (!top.length) return null;
  return (
    <Card>
      <CardHead title={t("Most reported")} sub={t("More than one report in this list")} icon={UsersRound} />
      <ul className="mod-facets">
        {top.map((name) => (
          <li key={name}>
            <button type="button" className={"mod-facet person" + (current === name.toLowerCase() ? " on" : "")} aria-pressed={current === name.toLowerCase()}
              title={tf("Reports about {name}", { name })} onClick={() => onPlayer(name)}>
              <Avatar name={name} size="sm" />
              <span className="mod-facet-label">
                <span className="ellipsis">{name}</span>
                <b className="num tone-danger">{fmtNum(about[name])}</b>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </Card>
  );
}

/** What each answer does, as the server does it. */
function HowAnswers() {
  const { t } = useLocale();
  const admin = useIsAdmin();
  return (
    <Card className="inset flat">
      <div className="card-body mod-how">
        <b>{t("How answers work")}</b>
        <ul>
          <li>{t("A sanction (warn, mute, ban) closes the report with what was done; the note is added to it.")}</li>
          <li>{t("Whoever reported the player hears that the staff acted, never how. A dismissal tells nobody.")}</li>
          <li>{admin ? t("Only administrators act on staff members.") : t("Reports about you, or about staff members, are answered by an administrator.")}</li>
        </ul>
      </div>
    </Card>
  );
}
