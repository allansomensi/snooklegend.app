<script lang="ts">
  import { Pencil, Percent, Sparkles, X } from "@lucide/svelte";
  import { api, seg } from "#lib/api.ts";
  import ScheduleCard from "#lib/components/schedule/ScheduleCard.svelte";
  import { dialogs } from "#lib/dialogs.svelte.ts";
  import { locale } from "#lib/locale.svelte.ts";
  import { useRefresh } from "#lib/query.svelte.ts";
  import { session } from "#lib/session.svelte.ts";
  import { attempt } from "#lib/toasts.svelte.ts";
  import type { CatalogItem, Promotion } from "#lib/types.ts";
  import Btn from "#lib/ui/Btn.svelte";
  import { Busy } from "#lib/ui/busy.svelte.ts";
  import Covered from "./Covered.svelte";
  import { promotionLine } from "./promotions.ts";

  /** A promotion running or to come: what it covers, with ways to change
   * it or call it off (administrators). */
  let { p, now, catalog, onEdit }: { p: Promotion; now: number; catalog: CatalogItem[]; onEdit: () => void } = $props();

  const { t, tf } = locale;
  const refresh = useRefresh();
  const busy = new Busy();
  const open = $derived(p.status === "live" || p.status === "scheduled");
  const discount = $derived(p.kind === "discount");

  async function cancel() {
    const ok = await dialogs.confirm({
      title: tf("Call off “{name}”?", { name: p.title }),
      text: p.status === "live" ? t("The shop's prices go back at once; players stop seeing it.") : t("Players stop seeing it coming."),
      confirm: t("Call off the promotion"),
    });
    if (ok && (await busy.run(() => attempt(() => api("/promotions/" + seg(p.id) + "/cancel", { method: "POST" }), t("Promotion called off."))))) void refresh();
  }
</script>

{#snippet actions()}
  <Btn label={t("Edit")} kind="sm" icon={Pencil} onclick={onEdit} />
  <Btn label={t("Call off the promotion")} kind="sm danger-soft" icon={X} busy={busy.busy} onclick={() => void cancel()} />
{/snippet}

<ScheduleCard icon={discount ? Percent : Sparkles} tone={discount ? "warning" : "info"} title={p.title}
  what={promotionLine(p)} status={p.status} starts={p.starts_at} ends={p.ends_at} {now} cancelledAt={p.cancelled_at}
  by={p.created_by} at={p.created_at} actions={session.isAdmin && open ? actions : undefined}>
  <Covered {p} {catalog} />
</ScheduleCard>
