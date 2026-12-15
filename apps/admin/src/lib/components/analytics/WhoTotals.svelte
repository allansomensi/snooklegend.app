<script lang="ts">
  import { Combine, MonitorSmartphone, PackagePlus, Users } from "@lucide/svelte";
  import { locale } from "#lib/locale.svelte.ts";
  import { platformIcon, platformName } from "#lib/platform.ts";
  import type { PlatformId, PlatformPlayersPage } from "#lib/types.ts";
  import Kpi from "#lib/ui/Kpi.svelte";

  /** The whole picture, whatever is searched for: the accounts with a known
   * game, those in more than one place, and the platforms played together. */
  let { d }: { d: PlatformPlayersPage } = $props();

  /** How many sets of platforms the tile lists. */
  const TOP_SETS = 3;
  const { t, tf, fmtNum, fmtPct } = locale;
  const { accounts, multi_platform, multi_channel, combinations } = $derived(d.totals);
  const share = (n: number) => (accounts ? tf("{share} of these accounts", { share: fmtPct((n * 100) / accounts, 1) }) : t("Nobody yet"));
  const setName = (platforms: PlatformId[]) => platforms.map(platformName).join(" + ");
  const rest = $derived(combinations.slice(TOP_SETS));
</script>

<div class="kpis cols-4">
  <Kpi label={t("Accounts with a known platform")} value={fmtNum(accounts)} icon={Users} tone="info"
    sub={t("Signed in with a version that says what it runs on")} />
  <Kpi label={t("On more than one platform")} value={fmtNum(multi_platform)} sub={share(multi_platform)} icon={MonitorSmartphone}
    tone={multi_platform ? "accent" : ""} title={t("Accounts that have signed in on two platforms or more")} />
  <Kpi label={t("Installed more than one way")} value={fmtNum(multi_channel)} sub={share(multi_channel)} icon={PackagePlus}
    title={t("Two ways or more: the Microsoft Store and the installer (.msi), for example")} />
  <div class="card kpi geo-sets">
    <div class="kpi-top">
      <span>{t("Platform combinations")}</span>
      <span class="kpi-icon"><Combine class="icon" aria-hidden="true" /></span>
    </div>
    {#if combinations.length}
      <ol class="geo-set-list">
        {#each combinations.slice(0, TOP_SETS) as c (c.platforms.join("+"))}
          <li>
            <span class="geo-set">
              <span class="geo-set-icons" aria-hidden="true">
                {#each c.platforms as p (p)}
                  {@const Icon = platformIcon(p)}
                  <Icon class="icon" />
                {/each}
              </span>
              <span class="ellipsis">{setName(c.platforms)}</span>
            </span>
            <b>{fmtNum(c.accounts)}</b>
          </li>
        {/each}
      </ol>
    {:else}
      <div class="kpi-sub">{t("Nobody on more than one platform yet")}</div>
    {/if}
    {#if rest.length}
      <div class="kpi-sub" title={rest.map((c) => setName(c.platforms) + ": " + fmtNum(c.accounts)).join("\n")}>
        {tf("and {n} more", { n: fmtNum(rest.length) })}
      </div>
    {/if}
  </div>
</div>
