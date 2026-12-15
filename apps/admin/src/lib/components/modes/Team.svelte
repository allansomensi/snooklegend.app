<script lang="ts">
  import type { Pair } from "#lib/types.ts";
  import PersonLink from "#lib/ui/PersonLink.svelte";
  import "#lib/styles/modes.css";

  /** A team: its two players, each a link to their page. */
  let { team, won = false, avatars = false }: { team: Pair<string>; won?: boolean; avatars?: boolean } = $props();
</script>

<span class={["team", won && "won"]}>
  <PersonLink name={team[0]} avatar={avatars} />
  <span class="amp" aria-hidden="true">&amp;</span>
  <PersonLink name={team[1]} avatar={avatars} />
</span>
