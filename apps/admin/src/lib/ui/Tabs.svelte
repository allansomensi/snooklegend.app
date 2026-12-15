<script lang="ts" module>
  import type { LucideIcon } from "@lucide/svelte";

  export interface TabItem {
    id: string;
    label: string;
    icon?: LucideIcon;
    count?: number | null;
    alert?: boolean;
    /** A link (the tab is an address) rather than a button. */
    href?: string;
  }
</script>

<script lang="ts">
  import { locale } from "#lib/locale.svelte.ts";

  let { items, current, onChange }: { items: TabItem[]; current: string; onChange?: (id: string) => void } = $props();

  const { fmtNum } = locale;
  let bar: HTMLDivElement | undefined = $state();
  let shown = false;

  // On a narrow screen the tabs scroll sideways: the current one is brought
  // into view (sideways only, the page doesn't move).
  $effect(() => {
    void current;
    const el = bar;
    const on = el?.querySelector<HTMLElement>(".tab.on");
    if (!el || !on || (on.offsetLeft >= el.scrollLeft && on.offsetLeft + on.offsetWidth <= el.scrollLeft + el.clientWidth)) return;
    el.scrollTo({ left: on.offsetLeft - (el.clientWidth - on.offsetWidth) / 2, behavior: shown ? "smooth" : "instant" });
    shown = true;
  });
</script>

{#snippet inner(item: TabItem)}
  {#if item.icon}<item.icon class="icon" aria-hidden="true" />{/if}
  {item.label}
  {#if item.count !== undefined && item.count !== null}<span class={["count", item.alert && "alert"]}>{fmtNum(item.count)}</span>{/if}
{/snippet}

<div class="tabs" role="tablist" bind:this={bar}>
  {#each items as item (item.id)}
    {#if item.href}
      <a href={item.href} class={["tab", current === item.id && "on"]} role="tab" aria-selected={current === item.id} data-sveltekit-reset="false">
        {@render inner(item)}
      </a>
    {:else}
      <button type="button" class={["tab", current === item.id && "on"]} role="tab" aria-selected={current === item.id} onclick={() => onChange?.(item.id)}>
        {@render inner(item)}
      </button>
    {/if}
  {/each}
</div>
