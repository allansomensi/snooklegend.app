<script lang="ts">
  import { Lock } from "@lucide/svelte";
  import GiftForm from "#lib/components/gifts/GiftForm.svelte";
  import { catalogQuery } from "#lib/items.ts";
  import { locale } from "#lib/locale.svelte.ts";
  import { session } from "#lib/session.svelte.ts";
  import Card from "#lib/ui/Card.svelte";
  import Empty from "#lib/ui/Empty.svelte";
  import Loaded from "#lib/ui/Loaded.svelte";
  import PageHead from "#lib/ui/PageHead.svelte";

  /** Presents from the staff to many players at once: coins, an item, days
   * of VIP, each in the player's inbox. A dry run first; then they're given. */
  const { t } = locale;
  const catalog = catalogQuery();
</script>

<div>
  <PageHead title={t("Presents to many")} sub={t("Coins, an item and days of VIP to a list of players, each told in their inbox")} />
  {#if session.isAdmin}
    <Loaded queries={[catalog]}>
      {#snippet children([e])}<GiftForm catalog={e.catalog} />{/snippet}
    </Loaded>
  {:else}
    <Card><Empty icon={Lock} title={t("Only administrators give presents")} text={t("They change what the players own.")} /></Card>
  {/if}
</div>
