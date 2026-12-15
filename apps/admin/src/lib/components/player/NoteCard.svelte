<script lang="ts">
  import { Check, Clock, StickyNote, Trash2, TriangleAlert } from "@lucide/svelte";
  import { api } from "#lib/api.ts";
  import { dialogs } from "#lib/dialogs.svelte.ts";
  import { locale } from "#lib/locale.svelte.ts";
  import { useRefresh } from "#lib/query.svelte.ts";
  import { session } from "#lib/session.svelte.ts";
  import { attempt } from "#lib/toasts.svelte.ts";
  import type { Note } from "#lib/types.ts";
  import Badge from "#lib/ui/Badge.svelte";
  import Btn from "#lib/ui/Btn.svelte";

  /** A staff note or a warning: who wrote it and when, whether the player
   * saw the warning; its author and the administrators may remove it. */
  let { n }: { n: Note } = $props();
  const { t, tf, ago } = locale;
  const refresh = useRefresh();
  const warning = $derived(n.kind === "warning");

  async function remove() {
    const ok = await dialogs.confirm({
      title: t("Remove this note?"),
      text: t("It is gone for every staff member. The audit log keeps that it was removed."),
      confirm: t("Remove"),
    });
    if (ok && (await attempt(() => api("/notes/" + n.id, { method: "DELETE" }), t("Note removed.")))) void refresh();
  }
</script>

<div class={["note-card", warning && "warning"]}>
  <div class="note-head">
    <span class="row">
      <Badge kind={warning ? "warning" : "info"} icon={warning ? TriangleAlert : StickyNote}>{warning ? t("Warning") : t("Note")}</Badge>
      <span>{tf("{name}, {when}", { name: n.author, when: ago(n.created_at) })}</span>
    </span>
    <span class="row">
      {#if warning}
        {#if n.delivered_at}
          <Badge kind="success" icon={Check}>{tf("seen {when}", { when: ago(n.delivered_at) })}</Badge>
        {:else}
          <Badge icon={Clock}>{t("waiting for the next sign-in")}</Badge>
        {/if}
      {/if}
      {#if n.author === session.me?.username || session.isAdmin}
        <Btn label={t("Remove")} kind="sm ghost" icon={Trash2} iconOnly onclick={() => void remove()} />
      {/if}
    </span>
  </div>
  <div class="note-text">{n.text}</div>
</div>
