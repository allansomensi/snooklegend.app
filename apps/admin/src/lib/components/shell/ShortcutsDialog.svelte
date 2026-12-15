<script lang="ts">
  import { Keyboard } from "@lucide/svelte";
  import { modKey } from "#lib/command.svelte.ts";
  import { locale } from "#lib/locale.svelte.ts";
  import { navItemsFor } from "#lib/nav.ts";
  import { session } from "#lib/session.svelte.ts";
  import Modal from "#lib/ui/Modal.svelte";

  let { onClose }: { onClose: () => void } = $props();
  const { t, tf } = locale;
  const mod = modKey();
  const rows = $derived<[string, string[]][]>([
    [t("Search or jump to…"), [mod, "K"]],
    [t("Search players"), ["/"]],
    [t("This list"), ["?"]],
    [t("Close a dialog or the replay"), ["Esc"]],
    [t("Fold or unfold the sidebar"), ["["]],
    ...navItemsFor(session.me?.role).map((n): [string, string[]] => [tf("Go to {page}", { page: t(n.label) }), ["g", n.key]]),
    [t("Replay: play or pause"), [t("Space")]],
    [t("Replay: previous or next stroke"), ["←", "→"]],
    [t("Replay: one frame back or forward"), [",", "."]],
  ]);
</script>

<Modal title={t("Keyboard shortcuts")} icon={Keyboard} {onClose}>
  <div class="shortcuts">
    {#each rows as [label, keys] (label)}
      <div class="sc">
        <span>{label}</span>
        <span>{#each keys as k (k)}<kbd>{k}</kbd>{/each}</span>
      </div>
    {/each}
  </div>
  {#snippet footer()}
    <button type="button" data-primary class="btn primary" onclick={onClose}>{t("Close")}</button>
  {/snippet}
</Modal>
