<script lang="ts" module>
  import type { ChatLine } from "#lib/types.ts";

  /** Which lines show: all, those players still see, or the deleted ones
   * (?deleted=0 hides the deleted lines, ?deleted=only shows only them). */
  type Show = "all" | "visible" | "deleted";

  /** Lines of one player this close together read as one block. */
  const SAME_BLOCK_SECS = 180;

  const dayKey = (at: number) => new Date(at * 1000).toDateString();

  /** The lines, newest first, each knowing whether a new day starts above
   * it, and whether it joins the newer line above (the same player, a
   * moment later: one block). */
  const rows = (lines: ChatLine[]) =>
    lines.map((l, k) => {
      const prev = lines[k - 1];
      const newDay = !prev || dayKey(prev.at) !== dayKey(l.at);
      const joined = !newDay && prev.kind === "player" && l.kind === "player" && prev.from === l.from && prev.at - l.at < SAME_BLOCK_SECS;
      return { l, newDay, joined };
    });
</script>

<script lang="ts">
  import { MessageSquare, Trash2, X } from "@lucide/svelte";
  import { api } from "#lib/api.ts";
  import { dayLabel } from "#lib/audit.ts";
  import Line from "#lib/components/chat/Line.svelte";
  import PinnedLine from "#lib/components/chat/PinnedLine.svelte";
  import { dialogs } from "#lib/dialogs.svelte.ts";
  import { locale } from "#lib/locale.svelte.ts";
  import { DebouncedParam, param, setParams } from "#lib/params.svelte.ts";
  import { apiQuery, useRefresh } from "#lib/query.svelte.ts";
  import { session } from "#lib/session.svelte.ts";
  import { attempt } from "#lib/toasts.svelte.ts";
  import Btn from "#lib/ui/Btn.svelte";
  import { Busy } from "#lib/ui/busy.svelte.ts";
  import Card from "#lib/ui/Card.svelte";
  import Empty from "#lib/ui/Empty.svelte";
  import Loaded from "#lib/ui/Loaded.svelte";
  import PageHead from "#lib/ui/PageHead.svelte";
  import Segmented from "#lib/ui/Segmented.svelte";
  import Updated from "#lib/ui/Updated.svelte";
  import { updatedAt } from "#lib/updated.ts";
  import "#lib/styles/moderation.css";

  /** The lounge's chat as the server keeps it, newest first: search it,
   * show or hide the deleted lines, pin, delete, warn or mute. */
  const { t, tf, fmtNum } = locale;
  const refresh = useRefresh();
  const clearing = new Busy();
  const show: Show = $derived(param("deleted") === "0" ? "visible" : param("deleted") === "only" ? "deleted" : "all");
  const who = new DebouncedParam("q");
  const term = $derived(param("q").toLowerCase());
  const q = apiQuery<{ lines: ChatLine[] }>(() => "/chat", () => ({ refetchInterval: 10_000 }));
  const pinned = apiQuery<{ line: ChatLine | null }>(() => "/chat/pinned", () => ({ refetchInterval: 10_000 }));
  const filtered = $derived(show !== "all" || !!term);
  const shows = (l: ChatLine) =>
    (show === "all" || (show === "visible" ? !l.deleted : !!l.deleted)) &&
    (!term || (l.from || "").toLowerCase().includes(term) || (l.text || "").toLowerCase().includes(term));

  async function clear() {
    const ok = await dialogs.confirm({
      title: t("Clear the lounge chat for everyone?"),
      text: t("Every line disappears from the players' screens (the staff keep them for reports)."),
      confirm: t("Clear the chat"),
    });
    if (ok && (await clearing.run(() => attempt(() => api("/chat/clear", { method: "POST" }), t("The chat was cleared."))))) void refresh();
  }

  function clearFilters() {
    who.set("");
    void setParams({ q: null, deleted: null });
  }
</script>

<div>
  <PageHead title={t("Lounge chat")} sub={t("The latest lines, newest first · refreshes every 10 seconds")}>
    <Updated at={updatedAt(q, pinned)} live onRefresh={() => { void q.refetch(); void pinned.refetch(); }} />
    {#if session.isAdmin}
      <Btn label={t("Clear the chat")} kind="danger-soft" icon={Trash2} busy={clearing.busy} onclick={() => void clear()} />
    {/if}
  </PageHead>
  <Loaded queries={[q]}>
    {#snippet children([d])}
      {@const all = d.lines.slice().reverse()}
      {@const deletedCount = all.filter((l) => l.deleted).length}
      {@const lines = all.filter(shows)}
      {@const pin = pinned.data?.line || null}
      <!-- Nothing to look through: no filters. -->
      <div class={["toolbar", !all.length && !filtered && "hidden"]}>
        <input class="input wide" type="search" placeholder={t("Name or words")} aria-label={t("Search the chat")} value={who.value}
          oninput={(e) => who.set(e.currentTarget.value)} />
        <Segmented
          name={t("Lines")}
          value={show}
          onChange={(v) => void setParams({ deleted: v === "all" ? null : v === "visible" ? "0" : "only" })}
          options={[["all", t("All"), all.length], ["visible", t("Visible"), all.length - deletedCount], ["deleted", t("Deleted lines"), deletedCount]]}
        />
        {#if filtered}
          <Btn label={t("Clear the filters")} kind="ghost" icon={X} onclick={clearFilters} />
        {/if}
      </div>
      <Card class="mod-chat">
        {#if pin}<PinnedLine line={pin} />{/if}
        {#if lines.length}
          <div class="mod-log" role="log" aria-label={t("Lounge chat")}>
            {#each rows(lines) as { l, newDay, joined } (l.id)}
              {#if newDay}
                <h3 class="mod-day"><span>{dayLabel(l.at)}</span></h3>
              {/if}
              <Line {l} pinned={pin?.id === l.id} {joined} {term} />
            {/each}
          </div>
        {:else}
          <Empty
            icon={MessageSquare}
            title={all.length ? t("No line matches.") : t("Nothing said yet")}
            text={all.length ? (show === "deleted" && !term ? t("No line was deleted.") : t("Try other words or another filter.")) : t("The lounge chat is quiet.")}
          />
        {/if}
        {#if all.length}
          <div class="pager">
            <span>{filtered ? tf("{shown} of {total} lines", { shown: fmtNum(lines.length), total: fmtNum(all.length) }) : tf("{n} lines kept", { n: fmtNum(all.length) })}</span>
            {#if deletedCount}<span class="faint">{tf("{n} deleted", { n: fmtNum(deletedCount) })}</span>{/if}
          </div>
        {/if}
      </Card>
    {/snippet}
  </Loaded>
</div>
