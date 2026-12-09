"use client";

import { useQuery } from "@tanstack/react-query";
import { Activity, ChartNoAxesCombined, Coins, ListOrdered, Timer, Undo2, User, UsersRound, type LucideIcon } from "lucide-react";
import Link from "@/admin/components/link";
import type { ReactNode } from "react";
import { useLocale } from "@/admin/components/providers/locale";
import { msg } from "@/admin/i18n";
import { api } from "@/admin/lib/api";
import { useApi } from "@/admin/lib/hooks";
import { parseClockWeek, parseDoublesPage } from "@/admin/lib/modes";
import { healthTone } from "@/admin/lib/ops";
import type { CoinAnalytics, Metrics, Overview } from "@/admin/lib/types";

/** One figure of the strip: a label with its icon, the value, a line under. */
function Stat({ label, icon: Icon, value, sub, href, tone, title }: {
  label: string;
  icon: LucideIcon;
  value: ReactNode;
  sub?: ReactNode;
  href?: string;
  tone?: string;
  title?: string;
}) {
  const inner = (
    <>
      <span className="dash-stat-label">
        <Icon className="icon" aria-hidden />
        <span className="ellipsis">{label}</span>
      </span>
      <b className={"dash-stat-value num ellipsis" + (tone ? " tone-" + tone : "")}>{value}</b>
      <span className="dash-stat-sub">{sub ?? " "}</span>
    </>
  );
  return href ? (
    <Link className="dash-stat link" href={href} title={title}>
      {inner}
    </Link>
  ) : (
    <div className="dash-stat" title={title}>
      {inner}
    </div>
  );
}

// "Under watch", not "Watch": in Portuguese and Spanish that word reads
// as watching a game.
const HEALTH_WORD: Record<string, string> = {
  healthy: msg("Healthy"), watch: msg("Under watch"), inflating: msg("Inflating"), deflating: msg("Deflating"), unknown: msg("Not known"),
};

/** The figures under the main ones, in two rows of four: what is played
 * now (games and open tables, the queue, doubles, against the clock this
 * week), then the community and the business (accounts, who comes back,
 * revenue, the coin economy). Each opens its page. */
export function FigureStrip({ o, m }: { o: Overview; m: Metrics }) {
  const { t, tf, tn, fmtNum, fmtPct, money } = useLocale();
  const coins = useApi<CoinAnalytics>("/analytics/coins?days=7", { refetchInterval: 300000 });
  const doubles = useQuery({
    queryKey: ["doubles-live"],
    queryFn: async ({ signal }) => parseDoublesPage(await api("/doubles?limit=1", { signal })).live,
    refetchInterval: 60000,
  });
  const clock = useQuery({
    queryKey: ["/time-attack", null, 1],
    queryFn: async ({ signal }) => parseClockWeek(await api("/time-attack?limit=1", { signal })),
    refetchInterval: 300000,
  });
  const revenue = (m.metrics.revenue || []).filter((r) => r[0] !== "msstore");
  const c = coins.data;
  const playing = doubles.data?.filter((g) => !g.finished) || [];
  const w = clock.data;
  return (
    <section className="card dash-strip" aria-label={t("More figures")}>
      <Stat label={t("Games now")} icon={Activity} value={fmtNum(o.matches_live)} sub={tn(o.tables_open, "{n} open table", "{n} open tables")} href="/admin/live" />
      <Stat label={t("In the queue")} icon={ListOrdered} value={fmtNum(m.queue.size)} sub={tf("median wait {s} s", { s: fmtNum(m.queue.median_wait_secs) })} />
      <Stat label={t("Doubles now")} icon={UsersRound} value={doubles.data ? fmtNum(playing.length) : "—"}
        sub={doubles.data ? tn(playing.filter((g) => g.rated).length, "{n} rated", "{n} rated") : null} href="/admin/doubles" />
      <Stat label={t("Against the clock")} icon={Timer} value={w ? tn(w.players, "{n} player", "{n} players") : "—"}
        sub={w ? (w.board[0] ? tf("quickest {time} · {name}", { time: w.board[0].time, name: w.board[0].username }) : t("nobody this week yet")) : null}
        href="/admin/time-attack" />
      <Stat label={t("Accounts")} icon={User} value={fmtNum(o.stored.users)} sub={tf("+{n} in 7 days", { n: fmtNum(o.stored.new_users_7d) })} href="/admin/players" />
      <Stat label={t("Back after 7 days")} icon={Undo2} value={fmtPct(m.metrics.retention_d7 || 0)}
        sub={tf("{pct} the next day", { pct: fmtPct(m.metrics.retention_d1 || 0) })} href="/admin/metrics" />
      <Stat label={t("Revenue in 30 days")} icon={Coins} value={revenue.length ? money(revenue[0][1], revenue[0][0]) : "—"}
        sub={revenue.length > 1 ? tf("and {n} other currencies", { n: revenue.length - 1 }) : revenue.length ? tn(revenue[0][2], "{n} payment", "{n} payments") : t("no payments")}
        href="/admin/economy" />
      <Stat label={t("Coin economy")} icon={ChartNoAxesCombined} value={c ? t(HEALTH_WORD[c.health] || c.health) : "—"} tone={c ? healthTone(c.health) : ""}
        sub={c ? (c.net_7d > 0 ? "+" : "") + fmtNum(c.net_7d) + " · " + fmtPct(c.net_7d_percent, 2) + " " + t("in 7 days") : null} href="/admin/analytics" />
    </section>
  );
}
