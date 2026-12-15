<script lang="ts">
  import { ChevronRight, CircleCheckBig, DatabaseZap, Flag, Network, RotateCw, Router, TrendingDown, TrendingUp, Wrench, type LucideIcon } from "@lucide/svelte";
  import type { Snippet } from "svelte";
  import { nowSecs } from "#lib/format.ts";
  import { locale } from "#lib/locale.svelte.ts";
  import { maintenanceAhead } from "#lib/ops.ts";
  import { apiQuery } from "#lib/query.svelte.ts";
  import { session } from "#lib/session.svelte.ts";
  import type { CoinAnalytics, Live, Maintenances, Metrics, Overview, Report } from "#lib/types.ts";
  import Names from "./Names.svelte";

  /**
   * What needs a staff member now, the most serious first: the server not
   * saving or restarting, a maintenance planned, reports waiting, players
   * online from one address, coins piling up or running out. Nothing: a calm
   * "All clear". The address itself (an IP) only for administrators; no
   * place is ever worked out from it.
   */
  let { o, m, reports }: { o: Overview; m: Metrics; reports: Report[] } = $props();

  type Tone = "danger" | "warning" | "info";
  const RANK: Record<Tone, number> = { danger: 0, warning: 1, info: 2 };

  interface Item {
    key: string;
    tone: Tone;
    icon: LucideIcon;
    title: string;
    text?: string | Snippet;
    href?: string;
    action?: string;
  }

  const { t, tf, tn, fmtNum, fmtPct, fmtDate, ago } = locale;
  const maint = apiQuery<Maintenances>(() => "/maintenance", () => ({ refetchInterval: 60_000 }));
  const live = apiQuery<Live>(() => "/live", () => ({ refetchInterval: 30_000 }));
  const coins = apiQuery<CoinAnalytics>(() => "/analytics/coins?days=7", () => ({ refetchInterval: 300_000 }));
  const pending = $derived([maint, live, coins].some((q) => q.data === undefined && !q.isError));

  const oneAddress = $derived(o.online >= 4 && o.addresses === 1);
  // The same thing as "every player from one address" when that shows.
  const groups = $derived(oneAddress ? [] : (live.data?.shared_addresses ?? []));

  const items = $derived.by(() => {
    const list: Item[] = [];
    if (!o.persistent) {
      list.push({
        key: "memory", tone: "danger", icon: DatabaseZap, title: t("Nothing is saved"),
        text: t("This server keeps everything in memory: accounts and games are lost when it stops."), href: "/system", action: t("Details"),
      });
    }
    if (m.draining) {
      list.push({ key: "draining", tone: "warning", icon: RotateCw, title: t("The server is restarting"), text: t("No new games start; the games in progress move to the next server.") });
    }
    if (oneAddress) {
      list.push({
        key: "one-address", tone: "warning", icon: Router, title: t("Every player comes from one address"),
        text: t("Set SNOOK_LEGEND_CLIENT_IP_HEADER (see DEPLOY.md), or the limits per address will turn players away."),
      });
    }
    const planned = maintenanceAhead(maint.data?.maintenance, nowSecs());
    if (planned) {
      list.push({
        key: "maintenance", tone: planned.status === "scheduled" ? "info" : "warning", icon: Wrench,
        title: tf("Maintenance {when}", { when: ago(planned.at) }),
        text: fmtDate(planned.at) + (planned.message ? " · " + planned.message : ""), href: "/maintenance", action: t("Details"),
      });
    }
    const open = o.stored.open_reports || 0;
    if (open > 0) {
      // The list holds the newest 200: the oldest only when it holds them all.
      const oldest = reports.length && reports.length >= open ? Math.min(...reports.map((r) => r.created_at)) : 0;
      list.push({
        key: "reports", tone: "warning", icon: Flag, title: tn(open, "{n} report waiting", "{n} reports waiting"),
        text: t("Players are waiting for an answer.") + (oldest ? " " + tf("The oldest came in {when}.", { when: ago(oldest) }) : ""),
        href: "/reports?status=open", action: t("Review"),
      });
    }
    if (groups.length) {
      const players = groups.reduce((a, g) => a + g.length, 0);
      list.push({
        key: "shared", tone: "info", icon: Network,
        title: groups.length === 1
          ? tf("{n} players online from one address", { n: fmtNum(players) })
          : tf("{n} players online from {groups} shared addresses", { n: fmtNum(players), groups: fmtNum(groups.length) }),
        text: sharedText, href: "/live?tab=players&shared=1", action: t("See live"),
      });
    }
    const c = coins.data;
    if (c && (c.health === "inflating" || c.health === "deflating")) {
      const up = c.health === "inflating";
      list.push({
        key: "coins", tone: up ? "warning" : "info", icon: up ? TrendingUp : TrendingDown,
        title: up ? t("The coin economy is inflating") : t("The coin economy is deflating"),
        text: tf("{net} coins in 7 days, {pct} of the coins in wallets", { net: (c.net_7d > 0 ? "+" : "") + fmtNum(c.net_7d), pct: fmtPct(c.net_7d_percent, 2) }),
        href: "/analytics", action: t("Details"),
      });
    }
    return list.sort((a, b) => RANK[a.tone] - RANK[b.tone]);
  });
</script>

{#snippet sharedText()}
  {@const ips = live.data?.addresses ?? {}}
  {#each groups as g, k (k)}
    {@const ip = session.isAdmin && g[0] ? ips[g[0]] : undefined}
    <span class="dash-shared-group">
      <Names names={g} />
      {#if ip}<span>(<a class="ip" href={"/players?q=" + encodeURIComponent(ip)} title={tf("Accounts from {ip}", { ip })}>{ip}</a>)</span>{/if}
    </span>
  {/each}
{/snippet}

{#if !items.length}
  {#if pending}
    <div class="skeleton dash-attn-loading" aria-busy="true" aria-label={t("Loading…")}></div>
  {:else}
    <section class="card dash-clear" aria-live="polite">
      <span class="dash-clear-icon" aria-hidden="true"><CircleCheckBig class="icon" /></span>
      <div class="dash-clear-text">
        <b>{t("All clear")}</b>
        <span>{t("Nothing needs you right now: the server is fine, no report is waiting, the coin economy is steady.")}</span>
      </div>
    </section>
  {/if}
{:else}
  <section class="card dash-attn" aria-labelledby="dash-attn-title">
    <div class="dash-attn-head">
      <h2 id="dash-attn-title">{t("Needs attention")}</h2>
      <span class={["badge", items[0]?.tone]}>{fmtNum(items.length)}</span>
    </div>
    <ul class="dash-attn-list">
      {#each items as it (it.key)}
        {@const Icon = it.icon}
        <li class={["dash-attn-row", it.tone]}>
          <span class="dash-attn-icon" aria-hidden="true"><Icon class="icon" /></span>
          <div class="dash-attn-text">
            <b id={"dash-attn-" + it.key}>
              <span class="sr-only">{it.tone === "danger" ? t("Urgent") + ": " : it.tone === "warning" ? t("Warning") + ": " : ""}</span>
              {it.title}
            </b>
            {#if typeof it.text === "string"}<span>{it.text}</span>{:else if it.text}<span>{@render it.text()}</span>{/if}
          </div>
          {#if it.href && it.action}
            <a class="btn sm dash-attn-go" href={it.href} aria-label={it.action} aria-describedby={"dash-attn-" + it.key} title={it.action}>
              <span class="dash-attn-go-label">{it.action}</span>
              <ChevronRight class="icon" aria-hidden="true" />
            </a>
          {/if}
        </li>
      {/each}
    </ul>
  </section>
{/if}
