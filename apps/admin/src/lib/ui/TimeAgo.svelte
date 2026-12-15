<script lang="ts">
  import { locale } from "#lib/locale.svelte.ts";

  /** "3 minutes ago", with the date as a tip; it keeps itself current. */
  let { at }: { at?: number | null | undefined } = $props();
  const { ago, fmtDate } = locale;

  let tick = $state(0);
  $effect(() => {
    const h = setInterval(() => tick++, 30_000);
    return () => clearInterval(h);
  });
  const text = $derived((void tick, ago(at)));
</script>

<time datetime={at ? new Date(at * 1000).toISOString() : undefined} title={fmtDate(at)}>{text}</time>
