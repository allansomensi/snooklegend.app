<script lang="ts">
  // A form's answer: done (green) or an error (red, read out at once).
  import type { Snippet } from "svelte";

  let { tone, children }: { tone: "ok" | "error"; children: Snippet } = $props();
</script>

<div
  role={tone === "error" ? "alert" : "status"}
  class="rounded-xl px-4 py-3 text-[15px] leading-relaxed ring-1 {tone === 'ok'
    ? 'bg-felt-500/15 text-cream ring-felt-400/40'
    : 'bg-red-500/10 text-red-200 ring-red-400/40'}"
>
  {@render children()}
</div>
