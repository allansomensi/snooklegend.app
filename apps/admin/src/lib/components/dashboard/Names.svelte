<script lang="ts">
  import { locale } from "#lib/locale.svelte.ts";
  import { playerHref } from "#lib/words.ts";

  /** Names as the language lists them ("Ana, Bruno and Carla"), each a link
   * to the player. */
  let { names }: { names: string[] } = $props();

  const parts = $derived.by((): { type: string; value: string }[] => {
    try {
      return new Intl.ListFormat(locale.lang, { type: "conjunction", style: "long" }).formatToParts(names);
    } catch {
      return names.flatMap((n, k) => (k ? [{ type: "literal", value: ", " }, { type: "element", value: n }] : [{ type: "element", value: n }]));
    }
  });
</script>

{#each parts as p, k (k)}{#if p.type === "element"}<a href={playerHref(p.value)}>{p.value}</a>{:else}{p.value}{/if}{/each}
