<script lang="ts">
  import { Bell, Pin, ShieldCheck, SquareMousePointer } from "@lucide/svelte";
  import { pinnedForGood } from "#lib/inbox.ts";
  import { actionWords, CATEGORIES } from "#lib/inbox-words.ts";
  import { locale } from "#lib/locale.svelte.ts";
  import type { Preview, PreviewLang } from "#lib/types.ts";
  import Badge from "#lib/ui/Badge.svelte";

  let { p, lang }: { p: Preview; lang: PreviewLang } = $props();
  const { t, tf, fmtDate } = locale;

  const n = $derived(p.notification);
  const r = $derived(p.rendered[lang]);
  const button = $derived(actionWords(n.action));
  const pinned = $derived(n.pinned_until ? (pinnedForGood(n.pinned_until) ? t("Pinned until taken down") : tf("Pinned until {when}", { when: fmtDate(n.pinned_until) })) : null);
</script>

<div class={["inbox-card", n.important && "important"]}>
  <div class="ic-head">
    <Bell class="icon" aria-hidden="true" />
    <b class="grow">{r.title}</b>
    <Badge>{t(CATEGORIES[p.category] || p.category)}</Badge>
  </div>
  {#if r.body}<p class="ic-body">{r.body}</p>{/if}
  <div class="badges">
    {#if n.important}<Badge kind="warning" icon={ShieldCheck}>{t("They must confirm reading it")}</Badge>{/if}
    {#if pinned}<Badge kind="info" icon={Pin}>{pinned}</Badge>{/if}
    {#if button}<Badge kind="accent" icon={SquareMousePointer}>{tf("Button: {action}", { action: button })}</Badge>{/if}
    {#if n.from}<Badge>{tf("Signed {name}", { name: n.from })}</Badge>{/if}
  </div>
</div>
