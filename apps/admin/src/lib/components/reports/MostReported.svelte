<script lang="ts">
  import { UsersRound } from "@lucide/svelte";
  import { locale } from "#lib/locale.svelte.ts";
  import Avatar from "#lib/ui/Avatar.svelte";
  import Card from "#lib/ui/Card.svelte";
  import CardHead from "#lib/ui/CardHead.svelte";
  import "#lib/styles/moderation.css";

  /** The players reported more than once in the list (a pattern, not a
   * one-off), the most first: one of them filters it. None: no card. */
  let { about, current, onPlayer }: { about: Record<string, number>; current: string; onPlayer: (name: string) => void } = $props();

  const { t, tf, fmtNum } = locale;
  const many = (name: string) => about[name] ?? 0;
  const top = $derived(
    Object.keys(about)
      .filter((name) => many(name) > 1)
      .sort((a, b) => many(b) - many(a) || a.localeCompare(b))
      .slice(0, 5),
  );
</script>

{#if top.length}
  <Card>
    <CardHead title={t("Most reported")} sub={t("More than one report in this list")} icon={UsersRound} />
    <ul class="mod-facets">
      {#each top as name (name)}
        {@const on = current === name.toLowerCase()}
        <li>
          <button type="button" class={["mod-facet person", on && "on"]} aria-pressed={on} title={tf("Reports about {name}", { name })} onclick={() => onPlayer(name)}>
            <Avatar {name} size="sm" />
            <span class="mod-facet-label">
              <span class="ellipsis">{name}</span>
              <b class="num tone-danger">{fmtNum(many(name))}</b>
            </span>
          </button>
        </li>
      {/each}
    </ul>
  </Card>
{/if}
