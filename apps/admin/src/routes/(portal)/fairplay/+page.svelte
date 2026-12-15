<script lang="ts" module>
  import type { FairPlay } from "#lib/types.ts";

  /** The player furthest above their tier, if anyone stands out. */
  const furthest = (d: FairPlay) => d.flagged.reduce<FairPlay["flagged"][number] | null>((a, r) => (!a || r.z > a.z ? r : a), null);
</script>

<script lang="ts">
  import { CircleCheck, Crosshair, Film, Scale, Sigma, Target, Users } from "@lucide/svelte";
  import { goto } from "$app/navigation";
  import { locale } from "#lib/locale.svelte.ts";
  import { apiQuery } from "#lib/query.svelte.ts";
  import "#lib/styles/moderation.css";
  import Badge from "#lib/ui/Badge.svelte";
  import Card from "#lib/ui/Card.svelte";
  import CardHead from "#lib/ui/CardHead.svelte";
  import { clickable } from "#lib/ui/clickable.ts";
  import DataTable from "#lib/ui/DataTable.svelte";
  import Empty from "#lib/ui/Empty.svelte";
  import Kpi from "#lib/ui/Kpi.svelte";
  import Loaded from "#lib/ui/Loaded.svelte";
  import PageHead from "#lib/ui/PageHead.svelte";
  import PersonLink from "#lib/ui/PersonLink.svelte";
  import Updated from "#lib/ui/Updated.svelte";
  import { updatedAt } from "#lib/updated.ts";
  import { playerHref } from "#lib/words.ts";

  /** Players who make far more hard shots than their tier: a reason to look
   * at their games, never a verdict. */
  const { t, tf, tn, fmtNum, fmtPct } = locale;
  const q = apiQuery<FairPlay>(() => "/aim");
  // How far above the tier, with the language's decimal sign ("+5,6σ").
  const one = $derived(new Intl.NumberFormat(locale.lang, { minimumFractionDigits: 1, maximumFractionDigits: 1 }));
  const sigma = (z: number) => "+" + one.format(z) + "σ";
</script>

<Loaded queries={[q]}>
  {#snippet children([d])}
    {@const top = furthest(d)}
    <div>
      <PageHead title={t("Fair play")} sub={t("Players who make far more hard shots than their tier")}>
        <Updated at={updatedAt(q)} onRefresh={() => void q.refetch()} />
      </PageHead>

      <!-- What the signal is, and what it is not, before any name. -->
      <Card class="mod-signal">
        <div class="mod-signal-step">
          <span class="mod-signal-icon" aria-hidden="true"><Crosshair class="icon" /></span>
          <div>
            <b>{t("Hard shots")}</b>
            <span>{t("Cuts of 45° or more over 1.5 m, under either of the rules.")}</span>
          </div>
        </div>
        <div class="mod-signal-step">
          <span class="mod-signal-icon" aria-hidden="true"><Users class="icon" /></span>
          <div>
            <b>{t("Compared within the tier")}</b>
            <span>{tf("Players with {n} or more hard shots, each against the players of their tier (by the higher of their two ratings).", { n: fmtNum(d.min_attempts) })}</span>
          </div>
        </div>
        <div class="mod-signal-step calm">
          <span class="mod-signal-icon" aria-hidden="true"><Scale class="icon" /></span>
          <div>
            <b>{t("A reason to look, not a verdict")}</b>
            <span>{t("Nobody is punished by this list: open the player, watch their games, and decide.")}</span>
          </div>
        </div>
      </Card>

      <div class="kpis cols-3 mod-kpis section">
        <Kpi label={t("Players compared")} value={fmtNum(d.players)} icon={Users} sub={tf("With {n} or more hard shots", { n: fmtNum(d.min_attempts) })} />
        <Kpi label={t("Standing out")} value={fmtNum(d.flagged.length)} icon={Target} tone={d.flagged.length ? "warning" : "success"}
          sub={d.players ? tf("{pct} of the players compared", { pct: fmtPct((d.flagged.length / d.players) * 100, 1) }) : undefined} />
        <Kpi label={t("Furthest from their tier")} value={top ? sigma(top.z) : "—"} icon={Sigma} tone={top && top.z >= 5 ? "danger" : ""}
          sub={top ? top.username : t("Nobody stands out")} href={top ? playerHref(top.username) : undefined} />
      </div>

      <div class="section">
        <Card>
          <CardHead title={t("To review")} sub={d.flagged.length ? t("The furthest above their tier first") : undefined} icon={Target} />
          {#if d.flagged.length}
            <DataTable
              headers={[t("Player"), { label: t("Higher rating"), cls: "num" }, { label: t("Hard shots made"), cls: "num" }, { label: t("Rate"), text: t("Rate") },
                { label: t("Tier average"), cls: "num" }, { label: t("Above the tier"), cls: "num" }, ""]}
            >
              {#each d.flagged as r (r.username)}
                <tr class="click" {...clickable(() => goto(playerHref(r.username)))}>
                  <td><PersonLink name={r.username} /></td>
                  <td class="num">{fmtNum(r.rating)}<div class="faint">{t(r.tier)}</div></td>
                  <td class="num">{tf("{made} of {attempts}", { made: fmtNum(r.made), attempts: fmtNum(r.attempts) })}</td>
                  <td>
                    <div class="mod-rate" title={tf("{rate} made; their tier's average: {mean}", { rate: fmtPct(r.rate * 100, 0), mean: fmtPct(r.tier_mean * 100, 0) })}>
                      <b class="num">{fmtPct(r.rate * 100, 0)}</b>
                      <span class="mod-rate-bar" aria-hidden="true">
                        <i class={r.z >= 5 ? "danger" : "warning"} style:width={Math.min(100, r.rate * 100) + "%"}></i>
                        <span class="mod-rate-mean" style:left={Math.min(100, r.tier_mean * 100) + "%"}></span>
                      </span>
                    </div>
                  </td>
                  <td class="num">{fmtPct(r.tier_mean * 100, 0)}<div class="faint">{tn(r.tier_players, "{n} player", "{n} players")}</div></td>
                  <td class="num"><Badge kind={r.z >= 5 ? "danger" : "warning"}>{sigma(r.z)}</Badge></td>
                  <td class="actions-cell">
                    <a class="btn sm" href={playerHref(r.username, "games")} onclick={(e) => e.stopPropagation()}>
                      <Film class="icon" aria-hidden="true" />
                      {t("Their games")}
                    </a>
                  </td>
                </tr>
              {/each}
            </DataTable>
            <div class="card-foot mod-signal-foot">
              <span class="mod-rate-key"><i aria-hidden="true" class="bar"></i>{t("Rate")}</span>
              <span class="mod-rate-key"><i aria-hidden="true" class="mean"></i>{t("Tier average")}</span>
              <span class="grow">
                {t("σ: how many standard deviations (the tier's usual spread) the player is above their tier's average. Listed: above the tier's 99th percentile (3σ in a tier of under 100 players), with 45% or more made.")}
              </span>
            </div>
          {:else}
            <Empty icon={CircleCheck} title={t("Nobody stands out")}
              text={d.players ? t("No player's hard shots are out of line with their tier.") : tf("Nobody has {n} hard shots yet: players are compared once they have.", { n: fmtNum(d.min_attempts) })} />
          {/if}
        </Card>
      </div>
    </div>
  {/snippet}
</Loaded>
