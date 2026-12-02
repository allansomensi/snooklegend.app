"use client";

import { CalendarRange, CircleCheck, FileText, Gavel, Percent, Trophy, Wrench } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AuditMini } from "@/admin/components/audit";
import { useLocale } from "@/admin/components/providers/locale";
import { ReasonBadge } from "@/admin/components/report-reason";
import { Card, CardHead, Empty, HealthRow, TimeAgo, clickable } from "@/admin/components/ui/bits";
import { useApi } from "@/admin/lib/hooks";
import type { AuditEntry, CalendarRange as Range, Maintenances, Metrics, Overview, Report } from "@/admin/lib/types";

/** A link in a card's head ("See all"). */
function HeadLink({ href, children }: { href: string; children: string }) {
  return (
    <Link className="btn sm ghost" href={href}>
      {children}
    </Link>
  );
}

const KIND_ICON: Record<string, typeof Trophy> = { promotion: Percent, auction: Gavel, maintenance: Wrench, tournament: Trophy, weekly_cup: Trophy };

/** What starts or runs in the next 7 days (the calendar). */
export function ThisWeek() {
  const { t, tf, fmtDate, ago } = useLocale();
  const q = useApi<Range>("/calendar", { refetchInterval: 300000 });
  const d = q.data;
  const list = d ? d.items.filter((i) => i.status !== "cancelled" && i.status !== "ended" && i.kind !== "vip_item" && i.starts_at < d.now + 7 * 86400).slice(0, 5) : [];
  return (
    <Card>
      <CardHead title={t("This week")}>
        <HeadLink href="/admin/calendar">{t("Calendar")}</HeadLink>
      </CardHead>
      {!d ? (
        <div className="dash-side-loading" aria-busy="true" aria-label={t("Loading…")}>
          <div className="skeleton" />
          <div className="skeleton" />
        </div>
      ) : list.length ? (
        <div className="mini-list">
          {list.map((i) => {
            const Icon = KIND_ICON[i.kind] || CalendarRange;
            const running = i.status === "live" || i.status === "started";
            return (
              <div key={i.kind + i.starts_at + String(i.id)} className="mi">
                <span className={"tl-dot " + (running ? "success" : "info")}><Icon className="icon" aria-hidden /></span>
                <div className="mi-main">
                  <b className="ellipsis">{i.title}</b>
                  <span className="mi-sub" title={fmtDate(running && i.ends_at ? i.ends_at : i.starts_at)}>{running && i.ends_at ? tf("ends {when}", { when: ago(i.ends_at) }) : fmtDate(i.starts_at)}</span>
                </div>
                <span className={"mi-side" + (running ? " tone-success" : "")}>{running ? t("Running") : ago(i.starts_at)}</span>
              </div>
            );
          })}
        </div>
      ) : (
        <Empty compact icon={CalendarRange} title={t("Nothing scheduled")} text={t("Events, tournaments, promotions and auctions of the next 7 days show up here.")} />
      )}
    </Card>
  );
}

/** The latest open reports; a click opens the reports. */
export function OpenReports({ reports, total }: { reports: Report[]; total: number }) {
  const { t, tf, fmtNum } = useLocale();
  const router = useRouter();
  const latest = [...reports].sort((a, b) => b.created_at - a.created_at).slice(0, 5);
  const all = Math.max(total, reports.length);
  return (
    <Card>
      <CardHead title={t("Open reports")} sub={all > latest.length ? tf("The latest {n} of {total}", { n: latest.length, total: fmtNum(all) }) : undefined}>
        <HeadLink href="/admin/reports">{t("See all")}</HeadLink>
      </CardHead>
      {latest.length ? (
        <div className="mini-list">
          {latest.map((r) => (
            <div key={r.id} className="mi click dash-report" {...clickable(() => router.push("/admin/reports"))}>
              <div className="mi-main">
                <span className="dash-report-top">
                  <b className="ellipsis">{r.target}</b>
                  <ReasonBadge reason={r.reason} />
                </span>
                <span className="mi-sub ellipsis">{tf("by {name}", { name: r.reporter })}</span>
              </div>
              <span className="mi-side"><TimeAgo at={r.created_at} /></span>
            </div>
          ))}
        </div>
      ) : (
        <Empty compact icon={CircleCheck} title={t("No open reports")} text={t("Nothing waits for the staff.")} />
      )}
    </Card>
  );
}

/** The latest staff actions (sign-ins left out). */
export function StaffActivity({ audit }: { audit: AuditEntry[] }) {
  const { t } = useLocale();
  const recent = audit.filter((e) => e.action !== "login").slice(0, 6);
  return (
    <Card>
      <CardHead title={t("Staff activity")}>
        <HeadLink href="/admin/audit">{t("Audit log")}</HeadLink>
      </CardHead>
      {recent.length ? (
        <div className="mini-list">{recent.map((e) => <AuditMini key={e.id} e={e} />)}</div>
      ) : (
        <Empty compact icon={FileText} title={t("Nothing yet")} text={t("Every staff action is written here.")} />
      )}
    </Card>
  );
}

/** The server's health in a few lines. */
export function ServerHealth({ o, m }: { o: Overview; m: Metrics }) {
  const { t, tf, tn, fmtDuration, ago } = useLocale();
  const maint = useApi<Maintenances>("/maintenance", { refetchInterval: 60000 });
  const planned = maint.data?.maintenance.find((x) => x.status === "scheduled" || x.status === "due" || x.status === "started");
  return (
    <Card>
      <CardHead title={t("The server")}>
        <HeadLink href="/admin/system">{t("Details")}</HeadLink>
      </CardHead>
      <div className="card-body health">
        <HealthRow ok={o.persistent} text={o.persistent ? t("Saved in the database") : t("Kept in memory only")} />
        <HealthRow ok={!m.draining} text={m.draining ? t("Restarting: no new games") : t("Taking new games")} />
        <HealthRow ok text={tf("Up for {time}", { time: fmtDuration(o.uptime_secs) })} side={"v" + o.version} />
        <HealthRow ok text={tn(o.addresses, "Players online from {n} address", "Players online from {n} addresses")} />
        {maint.data ? (
          <HealthRow ok={!planned} warnOnly text={planned ? tf("Maintenance {when}", { when: ago(planned.at) }) : t("No maintenance planned")} />
        ) : null}
        {o.motd ? (
          <div className="preview-box">
            <span className="faint">{t("Welcome message")}</span>
            {o.motd}
          </div>
        ) : null}
      </div>
    </Card>
  );
}
