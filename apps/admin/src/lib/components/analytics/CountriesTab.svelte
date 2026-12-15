<script lang="ts">
  import { ShieldCheck } from "@lucide/svelte";
  import { locale } from "#lib/locale.svelte.ts";
  import { apiQuery } from "#lib/query.svelte.ts";
  import type { CountryRow } from "#lib/types.ts";
  import Loaded from "#lib/ui/Loaded.svelte";
  import Updated from "#lib/ui/Updated.svelte";
  import { updatedAt } from "#lib/updated.ts";
  import Countries from "./Countries.svelte";
  import TabHead from "./TabHead.svelte";

  /**
   * Where players play from: by the country each player chose in their
   * profile (no location is ever worked out from an address). The world map
   * shaded by a figure, a country's figures beside it, and every country in a
   * ranking; the country and the figure chosen are kept in the address
   * (?tab=countries&country=BR&metric=active_30d).
   */
  const { t } = locale;
  const q = apiQuery<{ countries: CountryRow[]; online: number }>(() => "/analytics/countries", () => ({ refetchInterval: 60_000 }));
</script>

{#snippet privacy()}
  <span class="geo-privacy">
    <ShieldCheck class="icon" aria-hidden="true" />
    {t("By the country each player chose in their profile. No location is collected.")}
  </span>
{/snippet}

{#snippet updated()}<Updated at={updatedAt(q)} onRefresh={() => void q.refetch()} />{/snippet}

<div class="stack">
  <TabHead title={t("Where players play from")} sub={privacy} children={q.data ? updated : undefined} />
  <Loaded queries={[q]}>
    {#snippet children([d])}<Countries rows={d.countries} online={d.online} />{/snippet}
  </Loaded>
</div>
