<script lang="ts">
  import { locale } from "#lib/locale.svelte.ts";
  import { RULES, recordOf } from "#lib/rules.ts";
  import type { Records } from "#lib/types.ts";
  import { rulesName } from "#lib/words.ts";
  import RulesMark from "./RulesMark.svelte";

  /** Both ratings side by side, each with its mark (lists, the search). */
  let { p }: { p: { records?: Records; standings?: Records } } = $props();
  const { fmtNum, tn } = locale;
</script>

<span class="rating-pair">
  {#each RULES as r (r)}
    {@const x = recordOf(p, r)}
    <span class={["rp", !x.games && "unplayed"]} title={rulesName(r) + " · " + tn(x.games, "{n} rated game", "{n} rated games")}>
      <RulesMark rules={r} />{fmtNum(x.rating)}
    </span>
  {/each}
</span>
