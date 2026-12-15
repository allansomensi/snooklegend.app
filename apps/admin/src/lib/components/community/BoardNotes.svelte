<script lang="ts">
  import { MessageSquareText, Pin, PinOff, Trash2 } from "@lucide/svelte";
  import { api, seg } from "#lib/api.ts";
  import { dialogs } from "#lib/dialogs.svelte.ts";
  import { locale } from "#lib/locale.svelte.ts";
  import { useRefresh } from "#lib/query.svelte.ts";
  import { attempt } from "#lib/toasts.svelte.ts";
  import type { BoardNote } from "#lib/types.ts";
  import Btn from "#lib/ui/Btn.svelte";
  import Card from "#lib/ui/Card.svelte";
  import CardHead from "#lib/ui/CardHead.svelte";
  import TimeAgo from "#lib/ui/TimeAgo.svelte";
  import NoteView from "./NoteView.svelte";

  /** The notes on the lounge's board now, each with its author, how long
   * it stays, and "Take down". */
  let { notes, onNew }: { notes: BoardNote[]; onNew: () => void } = $props();

  const { t, tf, tn, fmtDate } = locale;
  const refresh = useRefresh();
  // Pinned first, then the newest.
  const sorted = $derived(notes.toSorted((a, b) => Number(!!b.pinned) - Number(!!a.pinned) || b.created_at - a.created_at));
  const pinned = $derived(notes.filter((n) => n.pinned).length);
  const sub = $derived(
    notes.length
      ? tn(notes.length, "{n} note", "{n} notes") + (pinned ? " · " + tn(pinned, "{n} is pinned", "{n} are pinned") : "")
      : t("What players read in the lounge"),
  );

  async function takeDown(n: BoardNote) {
    const ok = await dialogs.confirm({ title: t("Take this note down?"), confirm: t("Take down"), quote: { text: n.text } });
    if (ok && (await attempt(() => api("/board/" + seg(n.id), { method: "DELETE" }), t("Taken down.")))) void refresh();
  }
</script>

<Card>
  <CardHead title={t("On the board now")} icon={MessageSquareText} {sub} />
  {#if notes.length}
    <div class="card-body ops-notes">
      {#each sorted as n (n.id)}
        <NoteView kind={n.kind} text={n.text} pinned={n.pinned} button={n.action}>
          <div class="ops-note-foot">
            <span>
              {tf("by {name}", { name: n.author || "?" })} · <TimeAgo at={n.created_at} /> ·
              {#if n.expires_at}
                <span title={fmtDate(n.expires_at)}>{tf("until {when}", { when: fmtDate(n.expires_at) })}</span>
              {:else}
                {t("until taken down")}
              {/if}
            </span>
            <Btn label={t("Take down")} kind="sm ghost" icon={n.pinned ? PinOff : Trash2} onclick={() => void takeDown(n)} />
          </div>
        </NoteView>
      {/each}
    </div>
  {:else}
    <div class="empty-state ops-empty">
      <div class="empty-icon"><Pin class="icon" aria-hidden="true" /></div>
      <b>{t("The board is empty")}</b>
      <span>{t("Notes put here stay in the lounge for everyone.")}</span>
      <div class="ops-empty-action"><Btn label={t("Put up a note")} kind="sm" icon={Pin} onclick={onNew} /></div>
    </div>
  {/if}
</Card>
