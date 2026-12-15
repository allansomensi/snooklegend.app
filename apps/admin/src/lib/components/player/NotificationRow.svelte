<script lang="ts" module>
  import { Award, Bell, Gift, Mail, Scale, ShieldAlert, Trophy, TriangleAlert, type LucideIcon } from "@lucide/svelte";
  import type { Notification } from "#lib/types.ts";

  /** Each filter of the inbox: its icon and colour. */
  const LOOK: Record<string, [LucideIcon, string]> = {
    staff: [Mail, "info"], punishment: [ShieldAlert, "danger"], gift: [Gift, "success"], tournament: [Trophy, "warning"],
    achievement: [Award, "success"], game: [Bell, ""],
  };

  /** A notification's look by its kind (a warning stands out from a message). */
  export function notificationLook(n: Pick<Notification, "kind" | "category">): [LucideIcon, string] {
    if (n.kind === "warning") return [TriangleAlert, "warning"];
    if (n.kind === "rating_adjusted") return [Scale, "danger"];
    const c = n.category || "";
    return (Object.hasOwn(LOOK, c) ? LOOK[c] : undefined) ?? [Bell, ""];
  }
</script>

<script lang="ts">
  import { Pin } from "@lucide/svelte";
  import { nowSecs } from "#lib/format.ts";
  import { isPinned, pinnedForGood } from "#lib/inbox.ts";
  import { actionWords } from "#lib/inbox-words.ts";
  import { locale } from "#lib/locale.svelte.ts";
  import Badge from "#lib/ui/Badge.svelte";
  import TimeAgo from "#lib/ui/TimeAgo.svelte";
  import ReadState from "./ReadState.svelte";

  /** A notification as the staff see it: what it said, its button, when it
   * was sent and by whom, and whether it was read. */
  let { n }: { n: Notification } = $props();
  const { t, tf, fmtDate } = locale;
  const [Icon, tone] = $derived(notificationLook(n));
  const button = $derived(actionWords(n.action));
</script>

<div class={["notif-row", n.deleted_at && "deleted"]}>
  <span class="tl-dot {tone}"><Icon class="icon" aria-hidden="true" /></span>
  <div class="nr-main">
    <span class="row">
      <b>{n.title || n.kind}</b>
      {#if n.important}<Badge kind="warning">{t("Important")}</Badge>{/if}
      {#if isPinned(n, nowSecs())}
        <Badge kind="info" icon={Pin}>{pinnedForGood(n.pinned_until) ? t("pinned") : tf("pinned until {when}", { when: fmtDate(n.pinned_until) })}</Badge>
      {/if}
    </span>
    {#if n.body}<span class="nr-text">{n.body}</span>{:else if n.text}<span class="nr-text">{n.text}</span>{/if}
    {#if button}<span class="faint">{tf("Button: {action}", { action: button })}</span>{/if}
  </div>
  <div class="nr-side">
    <ReadState {n} />
    <span class="faint">{n.from ? tf("by {name}", { name: n.from }) : t("by the game")} · <TimeAgo at={n.created_at} /></span>
  </div>
</div>
