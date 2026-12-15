<script lang="ts">
  import { Star } from "@lucide/svelte";
  import { locale } from "#lib/locale.svelte.ts";
  import type { UserDetail } from "#lib/types.ts";
  import Card from "#lib/ui/Card.svelte";
  import CardHead from "#lib/ui/CardHead.svelte";
  import Empty from "#lib/ui/Empty.svelte";

  /** What the player unlocked in the game, the newest first, with the day. */
  let { d }: { d: UserDetail } = $props();
  const { t, tn, fmtDate, fmtDateOnly } = locale;
  const list = $derived([...d.achievements].sort((a, b) => b[1] - a[1]));
</script>

<Card>
  <CardHead title={t("Achievements")} sub={list.length ? tn(list.length, "{n} unlocked", "{n} unlocked") + " · " + t("newest first") : undefined} icon={Star} />
  {#if list.length}
    <div class="card-body">
      <ul class="pl-ach">
        {#each list as [code, at] (code)}
          <li>
            <span class="pl-ach-icon" aria-hidden="true"><Star class="icon" /></span>
            <span class="pl-ach-main">
              <span class="mono" title={code}>{code}</span>
              <time class="faint" datetime={new Date(at * 1000).toISOString()} title={fmtDate(at)}>{fmtDateOnly(at)}</time>
            </span>
          </li>
        {/each}
      </ul>
    </div>
  {:else}
    <Empty icon={Star} title={t("No achievements yet")} text={t("What they unlock in the game shows up here, with the day.")} />
  {/if}
</Card>
