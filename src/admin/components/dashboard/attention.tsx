"use client";

import { ChevronRight, CircleCheckBig, DatabaseZap, Flag, Network, RotateCw, Router, TrendingDown, TrendingUp, Wrench, type LucideIcon } from "lucide-react";
import Link from "@/admin/components/link";
import { Fragment, type ReactNode } from "react";
import { useLocale } from "@/admin/components/providers/locale";
import { playerHref } from "@/admin/components/ui/bits";
import { useApi, useIsAdmin } from "@/admin/lib/hooks";
import type { CoinAnalytics, Live, Maintenances, Metrics, Overview, Report } from "@/admin/lib/types";
import { nowSecs } from "@/admin/lib/format";
import { maintenanceAhead } from "@/admin/lib/ops";

type Tone = "danger" | "warning" | "info";
const RANK: Record<Tone, number> = { danger: 0, warning: 1, info: 2 };

interface Item {
  key: string;
  tone: Tone;
  icon: LucideIcon;
  title: ReactNode;
  text?: ReactNode;
  href?: string;
  action?: string;
}

/** Names as the language lists them ("Ana, Bruno and Carla"), each a link
 * to the player. */
function Names({ names }: { names: string[] }) {
  const { lang } = useLocale();
  let parts: { type: string; value: string }[];
  try {
    parts = new Intl.ListFormat(lang, { type: "conjunction", style: "long" }).formatToParts(names);
  } catch {
    parts = names.flatMap((n, k) => (k ? [{ type: "literal", value: ", " }, { type: "element", value: n }] : [{ type: "element", value: n }]));
  }
  return (
    <>
      {parts.map((p, k) => (p.type === "element" ? <Link key={k} href={playerHref(p.value)}>{p.value}</Link> : <Fragment key={k}>{p.value}</Fragment>))}
    </>
  );
}

/**
 * What needs a staff member now, the most serious first: the server not
 * saving or restarting, a maintenance planned, reports waiting, players
 * online from one address, coins piling up or running out. Nothing: a calm
 * "All clear". The address itself (an IP) only for administrators; no
 * place is ever worked out from it.
 */
export function NeedsAttention({ o, m, reports }: { o: Overview; m: Metrics; reports: Report[] }) {
  const { t, tf, tn, fmtNum, fmtPct, fmtDate, ago } = useLocale();
  const admin = useIsAdmin();
  const maint = useApi<Maintenances>("/maintenance", { refetchInterval: 60000 });
  const live = useApi<Live>("/live", { refetchInterval: 30000 });
  const coins = useApi<CoinAnalytics>("/analytics/coins?days=7", { refetchInterval: 300000 });
  const pending = [maint, live, coins].some((q) => q.data === undefined && !q.isError);

  const items: Item[] = [];
  if (!o.persistent) {
    items.push({
      key: "memory", tone: "danger", icon: DatabaseZap, title: t("Nothing is saved"),
      text: t("This server keeps everything in memory: accounts and games are lost when it stops."), href: "/admin/system", action: t("Details"),
    });
  }
  if (m.draining) {
    items.push({ key: "draining", tone: "warning", icon: RotateCw, title: t("The server is restarting"), text: t("No new games start; the games in progress move to the next server.") });
  }
  const oneAddress = o.online >= 4 && o.addresses === 1;
  if (oneAddress) {
    items.push({
      key: "one-address", tone: "warning", icon: Router, title: t("Every player comes from one address"),
      text: t("Set SNOOK_LEGEND_CLIENT_IP_HEADER (see DEPLOY.md), or the limits per address will turn players away."),
    });
  }
  const planned = maintenanceAhead(maint.data?.maintenance, nowSecs());
  if (planned) {
    items.push({
      key: "maintenance", tone: planned.status === "scheduled" ? "info" : "warning", icon: Wrench,
      title: tf("Maintenance {when}", { when: ago(planned.at) }),
      text: fmtDate(planned.at) + (planned.message ? " · " + planned.message : ""), href: "/admin/maintenance", action: t("Details"),
    });
  }
  const open = o.stored.open_reports || 0;
  if (open > 0) {
    // The list holds the newest 200: the oldest only when it holds them all.
    const oldest = reports.length && reports.length >= open ? Math.min(...reports.map((r) => r.created_at)) : 0;
    items.push({
      key: "reports", tone: "warning", icon: Flag, title: tn(open, "{n} report waiting", "{n} reports waiting"),
      text: t("Players are waiting for an answer.") + (oldest ? " " + tf("The oldest came in {when}.", { when: ago(oldest) }) : ""),
      href: "/admin/reports?status=open", action: t("Review"),
    });
  }
  // The same thing as "every player from one address" when that shows.
  const groups = oneAddress ? [] : live.data?.shared_addresses || [];
  if (groups.length) {
    const players = groups.reduce((a, g) => a + g.length, 0);
    const ips = live.data?.addresses || {};
    items.push({
      key: "shared", tone: "info", icon: Network,
      title: groups.length === 1
        ? tf("{n} players online from one address", { n: fmtNum(players) })
        : tf("{n} players online from {groups} shared addresses", { n: fmtNum(players), groups: fmtNum(groups.length) }),
      text: (
        <>
          {groups.map((g, k) => {
            const ip = admin ? ips[g[0]] : undefined;
            return (
              <Fragment key={k}>
                {k ? " · " : null}
                <Names names={g} />
                {ip ? (
                  <>
                    {" ("}
                    <Link className="ip" href={"/admin/players?q=" + encodeURIComponent(ip)} title={tf("Accounts from {ip}", { ip })}>{ip}</Link>
                    {")"}
                  </>
                ) : null}
              </Fragment>
            );
          })}
        </>
      ),
      href: "/admin/live?tab=players&shared=1", action: t("See live"),
    });
  }
  const c = coins.data;
  if (c && (c.health === "inflating" || c.health === "deflating")) {
    items.push({
      key: "coins", tone: c.health === "inflating" ? "warning" : "info", icon: c.health === "inflating" ? TrendingUp : TrendingDown,
      title: c.health === "inflating" ? t("The coin economy is inflating") : t("The coin economy is deflating"),
      text: tf("{net} coins in 7 days, {pct} of the coins in wallets", { net: (c.net_7d > 0 ? "+" : "") + fmtNum(c.net_7d), pct: fmtPct(c.net_7d_percent, 2) }),
      href: "/admin/analytics", action: t("Details"),
    });
  }
  items.sort((a, b) => RANK[a.tone] - RANK[b.tone]);

  if (!items.length) {
    if (pending) return <div className="skeleton dash-attn-loading" aria-busy="true" aria-label={t("Loading…")} />;
    return (
      <section className="card dash-clear" aria-live="polite">
        <span className="dash-clear-icon" aria-hidden>
          <CircleCheckBig className="icon" />
        </span>
        <div className="dash-clear-text">
          <b>{t("All clear")}</b>
          <span>{t("Nothing needs you right now: the server is fine, no report is waiting, the coin economy is steady.")}</span>
        </div>
      </section>
    );
  }
  const worst = items[0].tone;
  return (
    <section className="card dash-attn" aria-labelledby="dash-attn-title">
      <div className="dash-attn-head">
        <h2 id="dash-attn-title">{t("Needs attention")}</h2>
        <span className={"badge " + worst}>{fmtNum(items.length)}</span>
      </div>
      <ul className="dash-attn-list">
        {items.map((it) => {
          const Icon = it.icon;
          return (
            <li key={it.key} className={"dash-attn-row " + it.tone}>
              <span className="dash-attn-icon" aria-hidden>
                <Icon className="icon" />
              </span>
              <div className="dash-attn-text">
                <b id={"dash-attn-" + it.key}>
                  <span className="sr-only">{it.tone === "danger" ? t("Urgent") + ": " : it.tone === "warning" ? t("Warning") + ": " : ""}</span>
                  {it.title}
                </b>
                {it.text ? <span>{it.text}</span> : null}
              </div>
              {it.href && it.action ? (
                <Link className="btn sm dash-attn-go" href={it.href} aria-label={it.action} aria-describedby={"dash-attn-" + it.key} title={it.action}>
                  <span className="dash-attn-go-label">{it.action}</span>
                  <ChevronRight className="icon" aria-hidden />
                </Link>
              ) : null}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
