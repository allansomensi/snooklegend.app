<script lang="ts" module>
  import type { Snippet } from "svelte";

  /** A column's heading: its text, or an object with the text a phone shows
   * beside each value (`text`), its classes ("num") and, in a table that can
   * be ordered by its columns, how this one orders it now (`sort`). */
  export type Header = string | { label: string | Snippet; text?: string; cls?: string; sort?: "ascending" | "descending" | "none" };
</script>

<script lang="ts">
  import type { ClassValue } from "svelte/elements";

  /**
   * A table. On a phone (app.css, `table.data.cards`) each row becomes a
   * card: the `lead` column (from 1) on top, the others under it with their
   * heading. `cards={false}` keeps a table of short columns (numbers side by
   * side) a table, scrolling inside its card with its first column kept in view.
   */
  let { headers, children, class: cls, cards = true, lead = 1 }: {
    headers: Header[];
    /** The rows (<tr>…). */
    children: Snippet;
    class?: ClassValue;
    cards?: boolean;
    lead?: number;
  } = $props();

  // The headings as CSS strings (--th1, --th2…) for the cards' labels.
  const labels = $derived(
    headers
      .map((h, k) => {
        const text = typeof h === "string" ? h : (h.text ?? (typeof h.label === "string" ? h.label : ""));
        return text ? `--th${k + 1}: ${JSON.stringify(text)}` : "";
      })
      .filter(Boolean)
      .join("; "),
  );
</script>

<div class={["table-wrap", !cards && "scroll-x"]}>
  <table class={["data", cards && "cards", cls]} data-lead={cards ? lead : undefined} style={cards ? labels : undefined}>
    <thead>
      <tr>
        {#each headers as h, k (k)}
          {#if typeof h === "string"}<th>{h}</th>{:else}<th class={h.cls || ""} aria-sort={h.sort}>{#if typeof h.label === "string"}{h.label}{:else}{@render h.label()}{/if}</th>{/if}
        {/each}
      </tr>
    </thead>
    <tbody>{@render children()}</tbody>
  </table>
</div>
