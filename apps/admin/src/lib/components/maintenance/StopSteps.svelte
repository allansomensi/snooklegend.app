<script lang="ts">
  import { BellRing, Check, MessageSquareText, RefreshCw, Timer, type LucideIcon } from "@lucide/svelte";
  import { locale } from "#lib/locale.svelte.ts";
  import "#lib/styles/ops.css";
  import type { Maintenance } from "#lib/types.ts";

  /** What happens, step by step; with a stop planned, how far it is. */
  let { m, notices }: { m?: Maintenance | undefined; notices: number[] } = $props();

  const { t, tf } = locale;
  // 0: nothing planned; 1: planned (the banner is up, notices to come); 2: the time came; 3: restarting.
  const at = $derived(!m ? 0 : m.status === "scheduled" ? 1 : m.status === "due" ? 2 : 3);
  const steps: [LucideIcon, string, string][] = $derived([
    [BellRing, t("Every player gets a banner"), t("With the countdown, as soon as it is planned.")],
    [MessageSquareText, t("Lounge notices"), tf("{list} minutes before.", { list: notices.join(", ") })],
    [Timer, t("No new games start"), t("The games in progress finish first.")],
    [RefreshCw, t("The server restarts"), t("Players connect again by themselves.")],
  ]);
  /** Step k is done once the stop is past it, current while in it. */
  const stateOf = (k: number) => (!at ? "" : k === 0 || k < at ? "done" : k === at ? "now" : "");
</script>

<ol class="ops-steps">
  {#each steps as [Icon, title, text], k (k)}
    {@const state = stateOf(k)}
    <li class={state}>
      <span class="ops-step-dot">{#if state === "done"}<Check class="icon" aria-hidden="true" />{:else}<Icon class="icon" aria-hidden="true" />{/if}</span>
      <div>
        <b>{title}</b>
        <span>{text}</span>
      </div>
    </li>
  {/each}
</ol>
