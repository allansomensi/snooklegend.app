<script lang="ts">
  import { Pencil, Target, UserX, Users } from "@lucide/svelte";
  import { locale } from "#lib/locale.svelte.ts";
  import { parseDoublesRatings } from "#lib/modes.ts";
  import { RULES } from "#lib/rules.ts";
  import "#lib/styles/modes.css";
  import type { UserDetail } from "#lib/types.ts";
  import Kpi from "#lib/ui/Kpi.svelte";
  import AccountCard from "./AccountCard.svelte";
  import NetworkCard from "./NetworkCard.svelte";
  import PlatformsCard from "./PlatformsCard.svelte";
  import RulesStanding from "./RulesStanding.svelte";
  import StandingCard from "./StandingCard.svelte";

  /** The player at a glance: their standing under each of the rules, their
   * habits, the account, where they play, whether they are in trouble and
   * the addresses they came from. */
  let { d }: { d: UserDetail } = $props();

  const { t, tf, fmtNum, fmtPct } = locale;
  const u = $derived(d.user);
  const c = $derived(d.career || {});
  const pot = $derived(c.shots ? fmtPct(((c.potting_shots || 0) * 100) / c.shots) : "—");
  const doubles = $derived(parseDoublesRatings(d.doubles_ratings));
</script>

<div class="stack">
  <div class="grid-2">
    {#each RULES as r (r)}<RulesStanding {u} {r} now={d.presence?.rules === r} doubles={doubles[r]} />{/each}
  </div>
  <div class="kpis cols-4">
    <Kpi label={t("Casual games")} value={fmtNum(u.casual_games)} sub={t("not rated")} icon={Users} />
    <Kpi label={t("Potting")} value={pot} sub={c.best_run ? tf("best run {n}", { n: c.best_run }) : t("no shot kept yet")} icon={Target} />
    <Kpi label={t("Games left unfinished")} value={fmtNum(u.abandons)} sub={u.abandons > 3 ? t("more than usual") : t("within the usual")} icon={UserX}
      tone={u.abandons > 3 ? "danger" : ""} />
    <Kpi label={t("Name changes")} value={tf("{n} of {max}", { n: u.name_changes, max: 3 })} sub={t("their own, in the game")} icon={Pencil} />
  </div>
  <div class="pl-overview-cols">
    <div class="stack">
      <AccountCard {d} />
      <!-- An older server keeps only the last one (the account's "Plays on"). -->
      {#if d.clients}<PlatformsCard clients={d.clients} online={!!u.online} />{/if}
    </div>
    <div class="stack">
      <StandingCard {d} />
      <NetworkCard {d} />
    </div>
  </div>
</div>
