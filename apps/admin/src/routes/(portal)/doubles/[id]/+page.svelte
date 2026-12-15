<script lang="ts">
  import { createQuery } from "@tanstack/svelte-query";
  import { api, seg } from "#lib/api.ts";
  import DoublesGameView from "#lib/components/modes/DoublesGameView.svelte";
  import { locale } from "#lib/locale.svelte.ts";
  import { parseDoublesDetail } from "#lib/modes.ts";
  import Loaded from "#lib/ui/Loaded.svelte";
  import type { PageProps } from "./$types";

  /** A stored doubles game: the two teams, who won, each player's rating
   * change, its replay; annulling it (administrators). */
  let { params }: PageProps = $props();

  const { t } = locale;
  const q = createQuery(() => {
    const id = params.id;
    return {
      queryKey: ["/doubles/" + id],
      queryFn: async ({ signal }) => {
        const g = parseDoublesDetail(await api("/doubles/" + seg(id), { signal }));
        if (!g) throw new Error(t("No such doubles game."));
        return g;
      },
    };
  });
</script>

<Loaded queries={[q]}>
  {#snippet children([g])}<DoublesGameView {g} />{/snippet}
</Loaded>
