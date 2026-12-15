<script lang="ts">
  import { Activity, CalendarClock, Clock, MemoryStick, Plug, Server, Settings2, Shield, SlidersHorizontal } from "@lucide/svelte";
  import type { Snippet } from "svelte";
  import { seconds, weekday } from "#lib/components/settings/words.ts";
  import { locale } from "#lib/locale.svelte.ts";
  import { offsetLabel } from "#lib/ops.ts";
  import type { System, UsersPage } from "#lib/types.ts";
  import Badge from "#lib/ui/Badge.svelte";
  import Card from "#lib/ui/Card.svelte";
  import CardHead from "#lib/ui/CardHead.svelte";
  import Empty from "#lib/ui/Empty.svelte";
  import Kpi from "#lib/ui/Kpi.svelte";
  import PageHead from "#lib/ui/PageHead.svelte";
  import PersonLink from "#lib/ui/PersonLink.svelte";
  import RoleBadge from "#lib/ui/RoleBadge.svelte";
  import RulesBadge from "#lib/ui/RulesBadge.svelte";
  import TimeAgo from "#lib/ui/TimeAgo.svelte";
  import Updated from "#lib/ui/Updated.svelte";
  import { perRules } from "#lib/words.ts";
  import Health from "./Health.svelte";

  /** What runs, how it is set up, how busy it is, and the staff. */
  let { s, staff, at, onRefresh }: { s: System; staff: UsersPage; at: number; onRefresh: () => void } = $props();

  const { t, tf, tn, fmtNum, fmtDate, fmtDuration, fmtMinutes, fmtBytes } = locale;
  const r = $derived(s.settings);
  const cup = $derived(r.cup);
</script>

{#snippet kv(rows: [string, string | Snippet][])}
  <dl class="kv adm-kv">
    {#each rows as [k, v] (k)}
      <div class="contents">
        <dt>{k}</dt>
        <dd>{#if typeof v === "string"}{v}{:else}{@render v()}{/if}</dd>
      </div>
    {/each}
  </dl>
{/snippet}

{#snippet lanYes()}<Badge kind="info">{t("Yes")}</Badge>{/snippet}
{#snippet cupRules()}{#if cup}<RulesBadge rules={cup.rules} long />{/if}{/snippet}

<div class="stack">
  <PageHead title={t("Server")} sub={t("What runs, how it is set up, how busy it is")}>
    <Updated {at} {onRefresh} />
  </PageHead>

  <Health {s} />

  <div class="kpis cols-4">
    <Kpi label={t("Version")} value={s.version} icon={Server}
      sub={tf("protocol {p}", { p: s.protocol }) + (s.oldest_protocol !== s.protocol ? " · " + tf("lets in {from}–{to}", { from: s.oldest_protocol, to: s.protocol }) : "")} />
    <Kpi label={t("Up for")} value={fmtDuration(s.uptime_secs)} sub={tf("since {when}", { when: fmtDate(s.now - s.uptime_secs) })} icon={Clock} tone="success" />
    <Kpi label={t("Memory")} value={fmtBytes(s.memory_bytes)} sub={t("used by the server now")} icon={MemoryStick} tone="info" />
    <Kpi label={t("Connections")} value={fmtNum(s.online)} sub={tn(s.addresses, "{n} address", "{n} addresses") + " · " + perRules(s.online_by_rules)} icon={Plug}
      href="/live" />
  </div>

  <Card>
    <CardHead title={t("Right now")} icon={Activity} sub={t("How busy the server is")}>
      <a class="btn sm ghost" href="/live">{t("Live")}</a>
    </CardHead>
    <div class="stats-row adm-busy">
      <div><b>{fmtNum(s.games)}</b><span>{t("Games now")}</span></div>
      <div><b>{fmtNum(s.tables)}</b><span>{t("Open tables")}</span></div>
      <div><b>{fmtNum(s.queue)}</b><span>{t("In the queue")}</span></div>
      <div><b>{fmtNum(s.tournaments)}</b><span>{t("Tournaments")}</span></div>
      <div class={{ "adm-busy-warn": s.pending_writes > 50 }} title={t("results, saves and payments on their way to the database")}>
        <b>{fmtNum(s.pending_writes)}</b><span>{t("Writes waiting")}</span>
      </div>
    </div>
  </Card>

  <div class="grid-2 adm-sys-grid">
    <Card>
      <CardHead title={t("Configuration")} icon={Settings2} sub={t("As the server runs now")}>
        <a class="btn sm" href="/settings">
          <SlidersHorizontal class="icon" aria-hidden="true" />
          {t("Live settings")}
        </a>
      </CardHead>
      <div class="card-body">
        {@render kv([
          [t("Shot clock"), seconds(r.shot_clock_secs)],
          [t("Time to come back after a drop"), seconds(r.reconnect_grace_secs)],
          [t("Lounge chat kept"), tn(r.chat_history, "{n} line", "{n} lines")],
          [t("Connections per address"), fmtNum(r.max_connections_per_ip)],
          [t("Tournament no-show"), seconds(r.tournament_no_show_secs)],
          [t("Open tournaments at most"), fmtNum(r.max_open_tournaments)],
          [t("“Looking for a game” notes last"), seconds(r.seek_lifetime_secs)],
          [t("Local network server"), r.lan ? lanYes : t("No")],
        ])}
      </div>
    </Card>
    <div class="stack">
      <Card>
        <CardHead title={t("Weekly cup")} icon={CalendarClock}>
          {#if cup}<Badge kind="success dot">{t("On")}</Badge>{:else}<Badge kind="dot">{t("Off")}</Badge>{/if}
        </CardHead>
        <div class="card-body">
          {#if cup}
            {@render kv([
              [t("Name"), cup.name],
              [t("When"), tf("{day} at {time} ({offset})", {
                day: weekday(cup.weekday),
                time: String(cup.hour).padStart(2, "0") + ":" + String(cup.minute).padStart(2, "0"),
                offset: offsetLabel(cup.utc_offset),
              })],
              [t("Lasts"), fmtMinutes(cup.minutes)],
              [t("Entry"), cup.entry_fee ? tf("{n} coins", { n: fmtNum(cup.entry_fee) }) : t("free")],
              [t("Rules"), cupRules],
            ])}
          {:else}
            <p class="muted adm-sys-note">
              {t("No weekly cup is set up (SNOOK_LEGEND_CUP).")}
              <a href="/settings#group-weekly_cup">{t("Set it up in the live settings")}</a>
            </p>
          {/if}
        </div>
      </Card>
      <Card>
        <CardHead title={t("Staff")} icon={Shield} sub={tn(staff.total, "{n} member", "{n} members")} />
        {#if staff.users.length}
          <ul class="mini-list adm-staff">
            {#each staff.users as u (u.id)}
              <li class="mi">
                <div class="mi-main">
                  <PersonLink name={u.username} code={u.avatar} />
                </div>
                <RoleBadge role={u.role} />
                <span class="mi-side adm-staff-seen">
                  {#if u.online}<Badge kind="success dot">{t("Online")}</Badge>{:else}<TimeAgo at={u.last_seen} />{/if}
                </span>
              </li>
            {/each}
          </ul>
        {:else}
          <Empty icon={Shield} title={t("No staff yet")} compact />
        {/if}
      </Card>
    </div>
  </div>
</div>
