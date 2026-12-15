<script lang="ts" module>
  import type { ChatLine } from "#lib/types.ts";

  type Part = { text: string } | { mention: string; name: string };

  /** A line's text and the players it names ("@ana"), each with their real
   * name (only those the server says exist). */
  function parts(l: ChatLine): Part[] {
    const names = new Map((l.mentions || []).map((n) => [n.toLowerCase(), n]));
    if (!names.size) return [{ text: l.text }];
    const out: Part[] = [];
    let last = 0;
    for (const m of l.text.matchAll(/@([A-Za-z0-9_]{3,16})/g)) {
      const written = m[1] ?? "";
      const name = names.get(written.toLowerCase());
      if (!name) continue;
      out.push({ text: l.text.slice(last, m.index) }, { mention: written, name });
      last = m.index + m[0].length;
    }
    out.push({ text: l.text.slice(last) });
    return out;
  }
</script>

<script lang="ts">
  import { playerHref } from "#lib/words.ts";
  import Marked from "./Marked.svelte";
  import "#lib/styles/moderation.css";

  /** A line's text with the players it names ("@ana") lit, each a link;
   * the words searched for (`term`) marked. */
  let { l, term = "" }: { l: ChatLine; term?: string } = $props();
  const list = $derived(parts(l));
</script>

<span class="mod-text">{#each list as p, k (k)}{#if "mention" in p}<a class="mod-mention" href={playerHref(p.name)}>@{p.mention}</a>{:else}<Marked text={p.text} {term} />{/if}{/each}</span>
