<script lang="ts">
  import { Bell, Clock, Mail, Pin, TriangleAlert } from "@lucide/svelte";
  import { seg } from "#lib/api.ts";
  import { nowSecs } from "#lib/format.ts";
  import { flatNotification, isPinned, isRead } from "#lib/inbox.ts";
  import { CATEGORIES } from "#lib/inbox-words.ts";
  import { locale } from "#lib/locale.svelte.ts";
  import { param, setParams } from "#lib/params.svelte.ts";
  import { apiQuery } from "#lib/query.svelte.ts";
  import { session } from "#lib/session.svelte.ts";
  import "#lib/styles/ops.css";
  import type { Notification, UserDetail } from "#lib/types.ts";
  import Btn from "#lib/ui/Btn.svelte";
  import Card from "#lib/ui/Card.svelte";
  import CardHead from "#lib/ui/CardHead.svelte";
  import Empty from "#lib/ui/Empty.svelte";
  import Kpi from "#lib/ui/Kpi.svelte";
  import Loaded from "#lib/ui/Loaded.svelte";
  import Segmented from "#lib/ui/Segmented.svelte";
  import { playerActions } from "./actions.svelte.ts";
  import NotificationRow from "./NotificationRow.svelte";

  /** The player's inbox: everything the staff and the game told them, with
   * when each was read; a message from the staff. */
  let { d }: { d: UserDetail } = $props();

  const { t, tn, fmtNum } = locale;
  const actions = playerActions();
  const u = $derived(d.user);
  const q = apiQuery<{ notifications: Notification[] }>(() => "/users/" + seg(d.user.username) + "/notifications?limit=200", () => ({ refetchInterval: 30_000 }));
  const isSelf = $derived(session.me?.username.toLowerCase() === u.username.toLowerCase());
  const cat = $derived(param("cat", "all"));
  const all = $derived((q.data?.notifications ?? []).map(flatNotification));
  const list = $derived(all.filter((n) => cat === "all" || n.category === cat));
  const unread = $derived(all.filter((n) => !isRead(n) && !n.deleted_at).length);
  const waiting = $derived(all.filter((n) => n.important && !isRead(n) && !n.deleted_at).length);
  const pinned = $derived(all.filter((n) => isPinned(n, nowSecs()) && !n.deleted_at).length);
  const fromStaff = $derived(all.filter((n) => !!n.from).length);
  const options = $derived<[string, string, number][]>([
    ["all", t("All"), all.length],
    ...Object.keys(CATEGORIES)
      .filter((c) => all.some((n) => n.category === c))
      .map((c): [string, string, number] => [c, t(CATEGORIES[c]), all.filter((n) => n.category === c).length]),
  ]);
</script>

<Loaded queries={[q]}>
  <div class="stack">
    <div class="kpis cols-4">
      <Kpi label={t("Notifications")} value={fmtNum(all.length)} sub={tn(fromStaff, "{n} from the staff", "{n} from the staff")} icon={Bell} tone="info" />
      <Kpi label={t("Not read")} value={fmtNum(unread)} icon={Clock} tone={unread ? "warning" : ""} />
      <Kpi label={t("Important, not confirmed")} value={fmtNum(waiting)} icon={TriangleAlert} tone={waiting ? "danger" : ""} />
      <Kpi label={t("Pinned now")} value={fmtNum(pinned)} icon={Pin} />
    </div>
    <Card>
      <CardHead title={t("Their inbox")} sub={t("Newest first, also what they took out; worded in English as the game words it")} icon={Bell}>
        {#if !isSelf && !u.deleted_at}<Btn label={t("Send a message")} kind="sm primary" icon={Mail} onclick={() => actions.message(u)} />{/if}
      </CardHead>
      {#if all.length}
        <div class="card-body toolbar-in pl-filter">
          <Segmented name={t("Filter")} value={cat} onChange={(v) => void setParams({ cat: v === "all" ? null : v })} {options} />
        </div>
        {#each list as n (n.id)}
          <NotificationRow {n} />
        {:else}
          <Empty compact icon={Bell} title={t("Nothing of this kind")} />
        {/each}
      {:else}
        <Empty icon={Bell} title={t("Nothing sent yet")} text={t("Warnings, mutes, presents and messages from the staff show up here, with when they were read.")} />
      {/if}
    </Card>
  </div>
</Loaded>
