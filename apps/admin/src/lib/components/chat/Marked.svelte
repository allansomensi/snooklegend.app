<script lang="ts" module>
  /** `text` cut where `term` (in lower case) is, whatever its case. */
  function pieces(text: string, term: string): { text: string; hit: boolean }[] {
    if (!term) return [{ text, hit: false }];
    const lower = text.toLowerCase();
    const out: { text: string; hit: boolean }[] = [];
    let at = 0;
    for (let k = lower.indexOf(term); k >= 0; k = lower.indexOf(term, at)) {
      out.push({ text: text.slice(at, k), hit: false }, { text: text.slice(k, k + term.length), hit: true });
      at = k + term.length;
    }
    out.push({ text: text.slice(at), hit: false });
    return out;
  }
</script>

<script lang="ts">
  import "#lib/styles/moderation.css";

  /** Where the words searched for (`term`, in lower case) are, marked. */
  let { text, term = "" }: { text: string; term?: string } = $props();
  const parts = $derived(pieces(text, term));
</script>

{#each parts as p, k (k)}{#if p.hit}<mark class="mod-mark">{p.text}</mark>{:else}{p.text}{/if}{/each}
