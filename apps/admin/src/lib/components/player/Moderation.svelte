<script lang="ts">
  import { Flag, History, Shield, StickyNote, TriangleAlert } from "@lucide/svelte";
  import { auditLabel, auditLook } from "#lib/audit.ts";
  import ReportCard from "#lib/components/ReportCard.svelte";
  import { locale } from "#lib/locale.svelte.ts";
  import type { UserDetail } from "#lib/types.ts";
  import Btn from "#lib/ui/Btn.svelte";
  import Card from "#lib/ui/Card.svelte";
  import CardHead from "#lib/ui/CardHead.svelte";
  import Empty from "#lib/ui/Empty.svelte";
  import TimeAgo from "#lib/ui/TimeAgo.svelte";
  import { playerActions } from "./actions.svelte.ts";
  import NoteCard from "./NoteCard.svelte";
  import Rich from "./Rich.svelte";

  /** The staff's notes and warnings on the player, the reports about them,
   * and every staff action on the account. */
  let { d }: { d: UserDetail } = $props();

  const { t, tf, tn, fmtNum } = locale;
  const actions = playerActions();
  let allReports = $state(false);
  const u = $derived(d.user);
  const shown = $derived(allReports ? d.reports : d.reports.slice(0, 5));
</script>

<div class="grid-aside">
  <div class="stack">
    <Card>
      <CardHead
        title={t("Staff notes and warnings")}
        icon={StickyNote}
        sub={d.notes.length ? tn(d.notes.length, "{n} entry, newest first", "{n} entries, newest first") : undefined}
      >
        <Btn label={t("Note")} kind="sm" icon={StickyNote} onclick={() => actions.note(u, "note")} />
        {#if !u.deleted_at}<Btn label={t("Warn")} kind="sm" icon={TriangleAlert} onclick={() => actions.note(u, "warning")} />{/if}
      </CardHead>
      <div class="card-body">
        {#if d.notes.length}
          <div class="stack">
            {#each d.notes as n (n.id)}<NoteCard {n} />{/each}
          </div>
        {:else}
          <Empty compact icon={StickyNote} title={t("No notes yet")} text={t("Notes stay among the staff; warnings are shown to the player.")} />
        {/if}
      </div>
    </Card>
    <Card>
      <CardHead title={tf("Reports about {name}", { name: u.username })} sub={tn(d.reports.length, "{n} report", "{n} reports")} icon={Flag} />
      {#if d.reports.length}
        <div class="stack card-body">
          {#each shown as r (r.id)}<ReportCard {r} compact />{/each}
          {#if d.reports.length > shown.length}
            <div class="row">
              <Btn label={tf("Show all {n}", { n: fmtNum(d.reports.length) })} kind="sm" onclick={() => (allReports = true)} />
            </div>
          {/if}
        </div>
      {:else}
        <Empty compact icon={Flag} title={t("No reports")} text={t("Nobody has reported this player.")} />
      {/if}
    </Card>
  </div>
  <Card>
    <CardHead title={t("History")} sub={t("Every staff action on this account")} icon={History} />
    <div class="card-body">
      {#if d.moderation.length}
        <ol class="timeline">
          {#each d.moderation as e (e.id)}
            {@const [tone, Icon] = auditLook(e.action)}
            <li class="tl-item">
              <div class="tl-dot {tone}"><Icon class="icon" aria-hidden="true" /></div>
              <div class="tl-body">
                <span class="tl-title">{auditLabel(e.action)}</span>
                {#if e.details}
                  <span class="tl-text">
                    {#if e.action === "login"}
                      {#snippet ip()}<span class="ip">{e.details}</span>{/snippet}
                      <Rich text={t("from {ip}")} parts={{ ip }} />
                    {:else}
                      {e.details}
                    {/if}
                  </span>
                {/if}
                <span class="tl-meta">{tf("by {name}", { name: e.staff })} · <TimeAgo at={e.at} /></span>
              </div>
            </li>
          {/each}
        </ol>
      {:else}
        <Empty compact icon={Shield} title={t("A clean record")} text={t("No staff action has been taken on this account.")} />
      {/if}
    </div>
  </Card>
</div>
