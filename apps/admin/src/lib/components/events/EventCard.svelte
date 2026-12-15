<script lang="ts">
  import { X } from "@lucide/svelte";
  import { api, seg } from "#lib/api.ts";
  import ScheduleCard from "#lib/components/schedule/ScheduleCard.svelte";
  import { dialogs } from "#lib/dialogs.svelte.ts";
  import { eventKind, eventWhat } from "#lib/events.ts";
  import { locale } from "#lib/locale.svelte.ts";
  import { useRefresh } from "#lib/query.svelte.ts";
  import { session } from "#lib/session.svelte.ts";
  import { attempt } from "#lib/toasts.svelte.ts";
  import type { GameEvent } from "#lib/types.ts";
  import Btn from "#lib/ui/Btn.svelte";
  import { Busy } from "#lib/ui/busy.svelte.ts";
  import ItemPrize from "./ItemPrize.svelte";

  /** An event running or to come, with a way to call it off (administrators). */
  let { e, now }: { e: GameEvent; now: number } = $props();

  const { t, tf } = locale;
  const refresh = useRefresh();
  const busy = new Busy();
  const [, icon, tone] = $derived(eventKind(e.kind));

  async function cancel() {
    const ok = await dialogs.confirm({
      title: tf("Call off the event “{name}”?", { name: e.title }),
      text: e.kind === "tournament" ? t("If its tournament is open for sign-up, it is called off and every entry fee goes back.") : t("The boost stops at once."),
      confirm: t("Call off the event"),
    });
    if (ok && (await busy.run(() => attempt(() => api("/events/" + seg(e.id) + "/cancel", { method: "POST" }), t("Event called off."))))) void refresh();
  }
</script>

{#snippet actions()}
  <Btn label={t("Call off the event")} kind="sm danger-soft" icon={X} busy={busy.busy} onclick={() => void cancel()} />
{/snippet}

{#snippet prize()}
  {#if e.item_prize}<ItemPrize code={e.item_prize} />{/if}
{/snippet}

<ScheduleCard {icon} {tone} title={e.title} what={eventWhat({ ...e, item_prize: "" })} status={e.status}
  starts={e.starts_at} ends={e.ends_at} {now} cancelledAt={e.cancelled_at} by={e.created_by} at={e.created_at}
  actions={session.isAdmin && (e.status === "live" || e.status === "scheduled") ? actions : undefined}
  children={e.item_prize ? prize : undefined} />
