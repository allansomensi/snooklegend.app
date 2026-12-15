<script lang="ts" module>
  import type { Tournament } from "#lib/types.ts";

  export type Match = NonNullable<Tournament["rounds"]>[number][number];
</script>

<script lang="ts">
  import { Check } from "@lucide/svelte";
  import { locale } from "#lib/locale.svelte.ts";
  import { playerHref } from "#lib/words.ts";

  /** A knockout's bracket: a column a round, the lines joining each pair of
   * games to the next (on a phone, the rounds one under another). */
  let { rounds, ratings }: { rounds: Match[][]; ratings: Map<string, number> } = $props();

  const { t, tf, fmtNum } = locale;
  const n = $derived(rounds.length);
  const name = (k: number) =>
    k === n - 1 ? t("Final") : k === n - 2 ? t("Semi-finals") : k === n - 3 ? t("Quarter-finals") : tf("Round {n}", { n: k + 1 });
</script>

{#snippet matchBox(m: Match, first: boolean)}
  {@const decided = m.winner === 0 || m.winner === 1}
  <div class={["live-match", m.live && "on", decided && "done"]}>
    {#if m.live}<span class="live-match-tag">{t("Live")}</span>{/if}
    {#each [0, 1] as s (s)}
      {@const who = m.players[s]}
      {@const won = m.winner === s}
      {@const rating = who ? ratings.get(who) : undefined}
      <div class={["live-slot", won ? "won" : decided && "lost", !who && "empty"]}>
        {#if who}
          <a class="ellipsis" href={playerHref(who)}>{who}</a>
          {#if rating !== undefined}<span class="num live-slot-rating">{fmtNum(rating)}</span>{/if}
        {:else}
          <span class="ellipsis">{first ? t("Bye") : t("To be decided")}</span>
        {/if}
        {#if won}
          <Check class="icon" aria-hidden="true" />
          <span class="sr-only">{t("Winner")}</span>
        {/if}
      </div>
    {/each}
  </div>
{/snippet}

<div class="live-bracket">
  {#each rounds as round, k (k)}
    <section class={["live-round", k + 1 < n && (rounds[k + 1]?.length ?? 0) * 2 === round.length && "feeds", k && "fed"]} aria-label={name(k)}>
      <h4 class="live-round-name">{name(k)}</h4>
      <div class="live-round-games">
        {#each round as m, j (j)}
          <div class="live-cell">{@render matchBox(m, k === 0)}</div>
        {/each}
      </div>
    </section>
  {/each}
</div>
