<script lang="ts">
  import { Activity, ChartNoAxesCombined, Coins, ListOrdered, Timer, Undo2, User, UsersRound } from "@lucide/svelte";
  import { createQuery } from "@tanstack/svelte-query";
  import { api } from "#lib/api.ts";
  import { msg } from "#lib/i18n/index.ts";
  import { locale } from "#lib/locale.svelte.ts";
  import { parseClockWeek, parseDoublesPage } from "#lib/modes.ts";
  import { healthTone } from "#lib/ops.ts";
  import { apiQuery } from "#lib/query.svelte.ts";
  import type { CoinAnalytics, Metrics, Overview } from "#lib/types.ts";
  import Stat from "./Stat.svelte";

  /** The figures under the main ones, in two rows of four: what is played
   * now (games and open tables, the queue, doubles, against the clock this
   * week), then the community and the business (accounts, who comes back,
   * revenue, the coin economy). Each opens its page. */
  let { o, m }: { o: Overview; m: Metrics } = $props();

  // "Under watch", not "Watch": in Portuguese and Spanish that word reads
  // as watching a game.
  const HEALTH_WORD: Record<string, string> = {
    healthy: msg("Healthy"), watch: msg("Under watch"), inflating: msg("Inflating"), deflating: msg("Deflating"), unknown: msg("Not known"),
  };

  const { t, tf, tn, fmtNum, fmtPct, money } = locale;
  const coins = apiQuery<CoinAnalytics>(() => "/analytics/coins?days=7", () => ({ refetchInterval: 300_000 }));
  const doubles = createQuery(() => ({
    queryKey: ["doubles-live"],
    queryFn: async ({ signal }) => parseDoublesPage(await api("/doubles?limit=1", { signal })).live,
    refetchInterval: 60_000,
  }));
  const clock = createQuery(() => ({
    queryKey: ["/time-attack", null, 1],
    queryFn: async ({ signal }) => parseClockWeek(await api("/time-attack?limit=1", { signal })),
    refetchInterval: 300_000,
  }));

  const revenue = $derived((m.metrics.revenue || []).filter((r) => r[0] !== "msstore"));
  const playing = $derived(doubles.data?.filter((g) => !g.finished) ?? []);
  const c = $derived(coins.data);
  const w = $derived(clock.data);
  const first = $derived(w?.board[0]);
</script>

<section class="card dash-strip" aria-label={t("More figures")}>
  <Stat label={t("Games now")} icon={Activity} value={fmtNum(o.matches_live)} sub={tn(o.tables_open, "{n} open table", "{n} open tables")} href="/live" />
  <Stat label={t("In the queue")} icon={ListOrdered} value={fmtNum(m.queue.size)} sub={tf("median wait {s} s", { s: fmtNum(m.queue.median_wait_secs) })} />
  <Stat label={t("Doubles now")} icon={UsersRound} value={doubles.data ? fmtNum(playing.length) : "—"}
    sub={doubles.data ? tn(playing.filter((g) => g.rated).length, "{n} rated", "{n} rated") : null} href="/doubles" />
  <Stat label={t("Against the clock")} icon={Timer} value={w ? tn(w.players, "{n} player", "{n} players") : "—"}
    sub={w ? (first ? tf("quickest {time} · {name}", { time: first.time, name: first.username }) : t("nobody this week yet")) : null} href="/time-attack" />
  <Stat label={t("Accounts")} icon={User} value={fmtNum(o.stored.users)} sub={tf("+{n} in 7 days", { n: fmtNum(o.stored.new_users_7d) })} href="/players" />
  <Stat label={t("Back after 7 days")} icon={Undo2} value={fmtPct(m.metrics.retention_d7 || 0)}
    sub={tf("{pct} the next day", { pct: fmtPct(m.metrics.retention_d1 || 0) })} href="/metrics" />
  <Stat label={t("Revenue in 30 days")} icon={Coins} value={revenue[0] ? money(revenue[0][1], revenue[0][0]) : "—"}
    sub={revenue.length > 1
      ? tf("and {n} other currencies", { n: revenue.length - 1 })
      : revenue[0] ? tn(revenue[0][2], "{n} payment", "{n} payments") : t("no payments")}
    href="/economy" />
  <Stat label={t("Coin economy")} icon={ChartNoAxesCombined} value={c ? t(HEALTH_WORD[c.health] ?? c.health) : "—"} tone={c ? healthTone(c.health) : ""}
    sub={c ? (c.net_7d > 0 ? "+" : "") + fmtNum(c.net_7d) + " · " + fmtPct(c.net_7d_percent, 2) + " " + t("in 7 days") : null} href="/analytics" />
</section>
