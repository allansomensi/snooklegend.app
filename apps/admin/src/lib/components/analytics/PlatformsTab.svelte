<script lang="ts" module>
  export type Span = "online" | "days_7" | "days_30" | "ever";
  const SPANS: Span[] = ["online", "days_7", "days_30", "ever"];
</script>

<script lang="ts">
  import { locale } from "#lib/locale.svelte.ts";
  import { param, setParams } from "#lib/params.svelte.ts";
  import { apiQuery } from "#lib/query.svelte.ts";
  import type { PlatformAnalytics } from "#lib/types.ts";
  import Loaded from "#lib/ui/Loaded.svelte";
  import Segmented from "#lib/ui/Segmented.svelte";
  import Updated from "#lib/ui/Updated.svelte";
  import { updatedAt } from "#lib/updated.ts";
  import PlatformsView from "./PlatformsView.svelte";
  import TabHead from "./TabHead.svelte";
  import WhoPlaysWhere from "./WhoPlaysWhere.svelte";

  /** Players by what their game runs on (Windows, macOS, Linux, Android) and
   * how it was installed (Microsoft Store, .msi, an archive, Flathub, Google
   * Play…): online now, and the accounts whose game signed in over a span;
   * under them, who plays where (`WhoPlaysWhere`). */
  const { t } = locale;
  const span = $derived(SPANS.find((s) => s === param("span")) ?? "days_30");
  const q = apiQuery<PlatformAnalytics>(() => "/analytics/platforms", () => ({ refetchInterval: 60_000 }));
  const spanName = $derived<Record<Span, string>>({ online: t("Online now"), days_7: t("Last 7 days"), days_30: t("Last 30 days"), ever: t("Ever") });
  const spanSub = $derived<Record<Span, string>>({
    online: t("Players online now"),
    days_7: t("Accounts whose game signed in during the last 7 days"),
    days_30: t("Accounts whose game signed in during the last 30 days"),
    ever: t("Accounts whose game ever signed in (since version 0.14.0)"),
  });
</script>

<div class="stack">
  <TabHead title={t("What players play on")} sub={t("The platform the game runs on and where it was installed from")}>
    <Segmented name={t("Players")} value={span} onChange={(v) => setParams({ span: v === "days_30" ? null : v })}
      options={SPANS.map((s) => [s, spanName[s]])} />
    {#if q.data}<Updated at={updatedAt(q)} onRefresh={() => void q.refetch()} />{/if}
  </TabHead>
  <Loaded queries={[q]}>
    {#snippet children([d])}<PlatformsView {d} {span} name={spanName[span]} sub={spanSub[span]} />{/snippet}
  </Loaded>
  <WhoPlaysWhere settled={q.data !== undefined || q.isError} />
</div>
