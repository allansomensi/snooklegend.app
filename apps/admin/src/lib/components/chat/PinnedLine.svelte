<script lang="ts">
  import { Pin, PinOff } from "@lucide/svelte";
  import { api } from "#lib/api.ts";
  import { dialogs } from "#lib/dialogs.svelte.ts";
  import { locale } from "#lib/locale.svelte.ts";
  import { useRefresh } from "#lib/query.svelte.ts";
  import { attempt } from "#lib/toasts.svelte.ts";
  import type { ChatLine } from "#lib/types.ts";
  import Btn from "#lib/ui/Btn.svelte";
  import { Busy } from "#lib/ui/busy.svelte.ts";
  import TimeAgo from "#lib/ui/TimeAgo.svelte";
  import LineText from "./LineText.svelte";
  import "#lib/styles/moderation.css";

  /** The line pinned at the top of the lounge's chat, for everyone. */
  let { line }: { line: ChatLine } = $props();

  const { t } = locale;
  const refresh = useRefresh();
  const unpinning = new Busy();

  async function unpin() {
    const ok = await dialogs.confirm({ title: t("Take the pinned line down?"), text: t("It stays in the chat, no longer at the top."), confirm: t("Unpin"), tone: "warning" });
    if (ok && (await unpinning.run(() => attempt(() => api("/chat/unpin", { method: "POST" }), t("Line unpinned."))))) void refresh();
  }
</script>

<div class="mod-pinned" role="note" aria-label={t("Pinned line")}>
  <span class="mod-pinned-icon" aria-hidden="true">
    <Pin class="icon" />
  </span>
  <div class="mod-pinned-main">
    <span class="mod-pinned-hint">
      {t("Pinned at the top of the lounge's chat for everyone")}
      <span class="mod-pinned-when">· <TimeAgo at={line.at} /></span>
    </span>
    <span><b>{line.from}</b> <LineText l={line} /></span>
  </div>
  <Btn label={t("Unpin")} kind="sm" icon={PinOff} busy={unpinning.busy} onclick={() => void unpin()} />
</div>
