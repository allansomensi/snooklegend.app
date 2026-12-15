<script lang="ts">
  import { Ellipsis, EyeOff, Info, Megaphone, MicOff, Pin, Trash2, TriangleAlert } from "@lucide/svelte";
  import { api, seg } from "#lib/api.ts";
  import { playerActions } from "#lib/components/player/actions.svelte.ts";
  import { dialogs } from "#lib/dialogs.svelte.ts";
  import { locale } from "#lib/locale.svelte.ts";
  import { useRefresh } from "#lib/query.svelte.ts";
  import { session } from "#lib/session.svelte.ts";
  import { attempt } from "#lib/toasts.svelte.ts";
  import type { ChatLine } from "#lib/types.ts";
  import Avatar from "#lib/ui/Avatar.svelte";
  import Badge from "#lib/ui/Badge.svelte";
  import Btn from "#lib/ui/Btn.svelte";
  import DropMenu, { type MenuItem } from "#lib/ui/DropMenu.svelte";
  import { playerHref } from "#lib/words.ts";
  import LineText from "./LineText.svelte";
  import Marked from "./Marked.svelte";
  import "#lib/styles/moderation.css";

  /** A line of the lounge's chat, with what the staff may do to it (pin,
   * delete, warn or mute its author). `joined`: the same player's line
   * just above, a moment later, so one block. */
  let { l, pinned, joined, term }: { l: ChatLine; pinned: boolean; joined: boolean; term: string } = $props();

  const { t, fmtClock, fmtDate } = locale;
  const actions = playerActions();
  const refresh = useRefresh();
  const player = $derived(l.kind === "player");
  const person = $derived({ username: l.from, online: true });
  // Who deleted it, in words, and the tone.
  const deleted = $derived.by((): [string, string] | null => {
    if (!l.deleted) return null;
    const look: Record<string, [string, string]> = {
      author: [t("Deleted by the author"), ""],
      staff: [t("Deleted by the staff"), "warning"],
      removed: [t("Removed without a trace"), "danger"],
    };
    return look[l.deleted] ?? [l.deleted, ""];
  });
  const iso = $derived(new Date(l.at * 1000).toISOString());

  async function del(silent: boolean) {
    const ok = await dialogs.confirm({
      title: silent ? t("Remove this line without a trace?") : t("Delete this line?"),
      text: silent ? t("It disappears for everyone, with no sign it was there.") : t("Players see that the staff deleted it."),
      confirm: silent ? t("Remove") : t("Delete"),
      quote: { lead: l.from, text: l.text },
    });
    if (ok && (await attempt(() => api("/chat/" + seg(l.id) + "/delete", { method: "POST", body: { silent } }), silent ? t("Line removed.") : t("Line deleted.")))) {
      void refresh();
    }
  }

  async function pin() {
    const ok = await dialogs.confirm({
      title: t("Pin this line at the top of the chat?"),
      text: t("Every player in the lounge sees it above the chat until it is unpinned or deleted. It replaces the line pinned before."),
      confirm: t("Pin"),
      tone: "info",
      icon: Pin,
      quote: { lead: l.from, text: l.text },
    });
    if (ok && (await attempt(() => api("/chat/" + seg(l.id) + "/pin", { method: "POST" }), t("Line pinned.")))) void refresh();
  }

  const tools: MenuItem[] = $derived(
    player
      ? [
          ...(!l.deleted && !pinned ? [{ label: t("Pin at the top"), icon: Pin, onSelect: () => void pin() }] : []),
          ...(!l.deleted ? [{ label: t("Delete"), icon: Trash2, onSelect: () => void del(false) }] : []),
          ...(session.isAdmin && l.deleted !== "removed" ? [{ label: t("Remove without a trace"), icon: EyeOff, danger: true, onSelect: () => void del(true) }] : []),
          { label: t("Warn"), icon: TriangleAlert, onSelect: () => actions.note(person, "warning", () => {}) },
          { label: t("Mute"), icon: MicOff, onSelect: () => actions.mute(person, () => {}) },
        ]
      : [],
  );
</script>

<div class={["mod-line", !player && (l.kind === "announcement" ? "announcement" : "system"), l.deleted && "deleted", pinned && "pinned", joined && "joined"]}>
  <time class="mod-time" datetime={iso} title={fmtDate(l.at)}>{fmtClock(l.at)}</time>
  <span class="mod-line-mark" aria-hidden="true">
    {#if !joined}
      {#if player}
        <Avatar name={l.from} size="sm" />
      {:else}
        <span class="mod-line-icon">
          {#if l.kind === "announcement"}<Megaphone class="icon" />{:else}<Info class="icon" />{/if}
        </span>
      {/if}
    {/if}
  </span>
  <div class="mod-line-body">
    {#if !joined}
      <div class="mod-line-head">
        {#if player}
          <a class={["mod-from", l.admin && "staff"]} href={playerHref(l.from)}><Marked text={l.from} {term} /></a>
        {:else}
          <b class="mod-from">{l.from}</b>
        {/if}
        {#if l.admin}<Badge kind="danger">{t("Staff")}</Badge>{/if}
        {#if l.kind === "announcement"}<Badge kind="accent" icon={Megaphone}>{t("Announcement")}</Badge>{/if}
        <time class="mod-head-time" datetime={iso}>{fmtClock(l.at)}</time>
      </div>
    {/if}
    <div class="mod-line-text">
      <LineText {l} {term} />
      {#if pinned}<Badge kind="accent" icon={Pin}>{t("Pinned")}</Badge>{/if}
      {#if deleted}<Badge kind={deleted[1]} icon={deleted[1] === "danger" ? EyeOff : Trash2}>{deleted[0]}</Badge>{/if}
    </div>
  </div>
  {#if tools.length}
    <div class="mod-line-tools">
      <!-- A mouse: the buttons when over the line (or the keyboard in it). -->
      <div class="mod-tools-row" role="group" aria-label={t("Actions")}>
        {#each tools as it (it.label)}
          <Btn label={it.label} kind={it.danger ? "sm ghost mod-danger" : "sm ghost"} icon={it.icon} iconOnly onclick={it.onSelect} />
        {/each}
      </div>
      <!-- A finger: one button, the actions in a menu. -->
      <span class="mod-tools-menu">
        <DropMenu items={tools}>
          {#snippet trigger(props)}
            <button {...props} type="button" class="btn sm ghost icon-only" aria-label={t("Actions")} title={t("Actions")}>
              <Ellipsis class="icon" aria-hidden="true" />
            </button>
          {/snippet}
        </DropMenu>
      </span>
    </div>
  {:else}
    <span></span>
  {/if}
</div>
