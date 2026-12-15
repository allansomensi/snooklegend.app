<script lang="ts">
  import { Trophy, X } from "@lucide/svelte";
  import { api, seg } from "#lib/api.ts";
  import ItemPrize from "#lib/components/events/ItemPrize.svelte";
  import ScheduleCard from "#lib/components/schedule/ScheduleCard.svelte";
  import { dialogs } from "#lib/dialogs.svelte.ts";
  import { eventWhat } from "#lib/events.ts";
  import { locale } from "#lib/locale.svelte.ts";
  import { useRefresh } from "#lib/query.svelte.ts";
  import { session } from "#lib/session.svelte.ts";
  import { attempt } from "#lib/toasts.svelte.ts";
  import type { GameEvent } from "#lib/types.ts";
  import Btn from "#lib/ui/Btn.svelte";
  import { Busy } from "#lib/ui/busy.svelte.ts";

  /** An official tournament scheduled (an event of kind tournament), with a
   * way to call it off (administrators). */
  let { e, now }: { e: GameEvent; now: number } = $props();

  const { t, tf } = locale;
  const refresh = useRefresh();
  const busy = new Busy();

  async function cancel() {
    const ok = await dialogs.confirm({
      title: tf("Call off the event “{name}”?", { name: e.title }),
      text: t("If its tournament is open for sign-up, it is called off and every entry fee goes back."),
      confirm: t("Call off the tournament"),
    });
    if (ok && (await busy.run(() => attempt(() => api("/events/" + seg(e.id) + "/cancel", { method: "POST" }), t("Event called off."))))) void refresh();
  }
</script>

{#snippet actions()}
  <Btn label={t("Call off the tournament")} kind="sm danger-soft" icon={X} busy={busy.busy} onclick={() => void cancel()} />
{/snippet}

{#snippet prize()}
  {#if e.item_prize}<ItemPrize code={e.item_prize} />{/if}
{/snippet}

<ScheduleCard icon={Trophy} tone="info" title={e.title} what={eventWhat({ ...e, item_prize: "" })} status={e.starts_at <= now ? "live" : "scheduled"}
  starts={e.starts_at} ends={e.ends_at} {now} by={e.created_by} at={e.created_at}
  actions={session.isAdmin ? actions : undefined} children={e.item_prize ? prize : undefined} />
