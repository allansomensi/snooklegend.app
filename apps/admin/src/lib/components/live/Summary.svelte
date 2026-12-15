<script lang="ts">
  import { Activity, ListOrdered, Table, Trophy, Users, type LucideIcon } from "@lucide/svelte";
  import { locale } from "#lib/locale.svelte.ts";
  import { gamesByRules } from "#lib/rules.ts";
  import type { Live, PerRules, System } from "#lib/types.ts";
  import Card from "#lib/ui/Card.svelte";
  import { perRules } from "#lib/words.ts";

  /** The figures of the moment, side by side; each one opens what it counts.
   * What the tabs below count comes from the same answer (/live), so a figure
   * and its tab never differ; the tables and the queue from /system. */
  let { d, s }: { d: Live; s: System } = $props();

  interface Stat {
    href: string;
    icon: LucideIcon;
    label: string;
    value: number;
    sub: string;
    tone?: string;
    /** How many under each of the rules, drawn as a bar before `sub`. */
    split?: PerRules;
  }

  const { t, tf, tn, fmtNum } = locale;
  const stats = $derived.by((): Stat[] => {
    const playing = d.rooms.filter((r) => !r.finished);
    const games = gamesByRules(playing);
    const online = gamesByRules(d.players);
    const running = d.tournaments.filter((tm) => tm.state === "running").length;
    const signing = d.tournaments.filter((tm) => tm.state === "registering").length;
    const atTables = d.players.filter((p) => p.status === "waiting").length;
    return [
      { href: "/live?tab=players", icon: Users, tone: "success", label: t("Online now"), value: d.players.length, sub: perRules(online), split: online },
      { href: "/live", icon: Activity, tone: "info", label: t("Games in progress"), value: playing.length, sub: perRules(games), split: games },
      {
        href: "/live?tab=players&status=looking", icon: Table, label: t("Open tables"), value: s.tables,
        sub: atTables ? tn(atTables, "{n} player waiting", "{n} players waiting") : t("nobody waiting"),
      },
      { href: "/live?tab=players&status=looking", icon: ListOrdered, tone: s.queue ? "warning" : "", label: t("In the queue"), value: s.queue, sub: t("waiting in “Play now”") },
      {
        href: "/live?tab=tournaments", icon: Trophy, tone: running ? "accent" : "", label: t("Tournaments"), value: d.tournaments.length,
        sub: d.tournaments.length ? tf("{running} running · {signing} signing up", { running: fmtNum(running), signing: fmtNum(signing) }) : t("none now"),
      },
    ];
  });
</script>

<!-- How many under each of the rules: a thin bar (green Brazilian, blue
     official, as their badges) and the words. -->
{#snippet rulesSplit(n: PerRules, label: string)}
  {@const b = n.brazilian || 0}
  {@const o = n.official || 0}
  <span class="live-split" aria-hidden="true">
    {#if b + o}
      <i class="br" style:flex-grow={b}></i>
      <i class="of" style:flex-grow={o}></i>
    {/if}
  </span>
  <span class="ellipsis">{label}</span>
{/snippet}

<Card class="live-strip">
  {#each stats as st (st.label)}
    <a href={st.href} class={["live-stat", st.tone]} data-sveltekit-replacestate data-sveltekit-reset="false">
      <span class="live-stat-label">
        <st.icon class="icon" aria-hidden="true" />
        {st.label}
      </span>
      <span class="live-stat-value num">{fmtNum(st.value)}</span>
      <span class="live-stat-sub">{#if st.split}{@render rulesSplit(st.split, st.sub)}{:else}{st.sub}{/if}</span>
    </a>
  {/each}
</Card>
