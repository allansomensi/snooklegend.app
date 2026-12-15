<script lang="ts">
  import { seg } from "#lib/api.ts";
  import MatchView from "#lib/components/match/MatchView.svelte";
  import { apiQuery } from "#lib/query.svelte.ts";
  import "#lib/styles/modes.css";
  import "#lib/styles/ops.css";
  import type { MatchDetail } from "#lib/types.ts";
  import Loaded from "#lib/ui/Loaded.svelte";
  import type { PageProps } from "./$types";

  /** A stored game, shot by shot: who played what, how, and how long it was
   * thought over. */
  let { params }: PageProps = $props();

  const q = apiQuery<MatchDetail>(() => "/matches/" + seg(params.id));
</script>

<Loaded queries={[q]}>
  {#snippet children([d])}<MatchView {d} />{/snippet}
</Loaded>
