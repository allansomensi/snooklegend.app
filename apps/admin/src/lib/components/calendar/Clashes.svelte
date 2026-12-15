<script lang="ts">
  import { locale } from "#lib/locale.svelte.ts";
  import type { Clash } from "#lib/ops.ts";
  import "#lib/styles/ops.css";
  import AlertBox from "#lib/ui/AlertBox.svelte";
  import { shortDate } from "#lib/components/schedule/schedule.ts";

  /** What runs at the same time and shouldn't (the first 8). */
  let { list }: { list: Clash[] } = $props();

  const { t, tf, tn } = locale;
</script>

{#snippet text()}
  <ul class="ops-clash-list">
    {#each list.slice(0, 8) as c, k (k)}
      <li>
        <span class="faint">{c.why === "maintenance" ? t("During a maintenance:") : t("At the same time:")}</span> <b>{c.a.title}</b> × <b>{c.b.title}</b>
        <span class="faint num">· {shortDate(Math.max(c.a.starts_at, c.b.starts_at))}</span>
      </li>
    {/each}
    {#if list.length > 8}<li>{tf("and {n} more", { n: list.length - 8 })}</li>{/if}
  </ul>
{/snippet}

<AlertBox tone="warning" title={tn(list.length, "{n} clash", "{n} clashes")} {text} />
