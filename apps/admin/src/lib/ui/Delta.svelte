<script lang="ts">
  import { ArrowDownRight, ArrowUpRight, Minus } from "@lucide/svelte";
  import { locale } from "#lib/locale.svelte.ts";

  /** A change against a period before: an arrow, the figure, green when it
   * goes the good way (`good`: up by default), red the other. */
  let { value, pct = false, good = "up", pill = false, title }: {
    value: number;
    pct?: boolean;
    good?: "up" | "down";
    pill?: boolean;
    title?: string;
  } = $props();

  const { fmtNum, fmtPct } = locale;
  const dir = $derived(value > 0 ? "up" : value < 0 ? "down" : "flat");
  const tone = $derived(dir === "flat" ? "flat" : dir === good ? "up" : "down");
  const Icon = $derived(dir === "up" ? ArrowUpRight : dir === "down" ? ArrowDownRight : Minus);
  const text = $derived((value > 0 ? "+" : value < 0 ? "−" : "") + (pct ? fmtPct(Math.abs(value)) : fmtNum(Math.abs(value))));
</script>

<span class={["delta", tone, pill && "pill"]} {title}>
  <Icon class="icon" aria-hidden="true" />
  {text}
</span>
