<script lang="ts">
  import type { Stroke } from "#lib/types.ts";
  import { clickable } from "#lib/ui/clickable.ts";
  import { isFoulStroke, strokeSummary } from "./strokes.ts";

  /** The game's strokes, the current one marked: a click goes to one, and
   * while the game plays the list follows it. */
  let { strokes, names, current, follow, onPick }: {
    strokes: Stroke[];
    names: string[];
    current: number;
    follow: boolean;
    onPick: (k: number) => void;
  } = $props();

  let list: HTMLOListElement | null = $state(null);

  $effect(() => {
    if (!follow || !strokes.length) return;
    list?.children[Math.min(current, strokes.length - 1)]?.scrollIntoView({ block: "nearest" });
  });
</script>

<ol bind:this={list} class="stroke-list">
  {#each strokes as s, k (k)}
    {@const [who, what] = strokeSummary(s, names)}
    <li class={[isFoulStroke(s) && "foul", k === current && "current"]} aria-current={k === current ? "step" : undefined} {...clickable(() => onPick(k))}>
      <span class="n">{k + 1}</span>
      <span class={"who seat" + s.seat}>{who}</span>
      <span class="what">{what}</span>
    </li>
  {/each}
</ol>
