<script lang="ts">
  import type { LucideIcon } from "@lucide/svelte";
  import type { HTMLButtonAttributes } from "svelte/elements";
  import Spinner from "./Spinner.svelte";

  interface Props extends Omit<HTMLButtonAttributes, "children"> {
    label: string;
    /** Classes after "btn": "primary", "sm ghost", "danger-soft"… */
    kind?: string;
    icon?: LucideIcon | undefined;
    /** Only the icon shows; the label names it for screen readers and as a tip. */
    iconOnly?: boolean;
    busy?: boolean;
    ref?: HTMLButtonElement | null;
  }

  let { label, kind = "", icon: Icon, iconOnly = false, busy = false, class: cls, title, disabled, ref = $bindable(null), ...rest }: Props = $props();
</script>

<button
  bind:this={ref}
  type="button"
  class={["btn", kind, iconOnly && "icon-only", cls]}
  aria-label={iconOnly ? label : undefined}
  title={title ?? (iconOnly ? label : undefined)}
  {...rest}
  disabled={disabled || busy}
>
  {#if busy}<Spinner />{:else if Icon}<Icon class="icon" aria-hidden="true" />{/if}
  {#if !iconOnly}{label}{/if}
</button>
