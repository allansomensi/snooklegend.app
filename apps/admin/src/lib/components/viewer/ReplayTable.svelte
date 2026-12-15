<script lang="ts" module>
  /** Where a ball is (mm), or null once it has left the table. */
  export type Spot = [number, number] | null;

  const BALL_COLORS = ["#f4efe2", "#f2c200", "#2051c9", "#d42a2a", "#6c2fa3", "#f07a1a", "#1d8a3a", "#8a2323", "#141414"];
  const ballColor = (n: number) => BALL_COLORS[n > 8 ? n - 8 : n];
  const BALLS = Array.from({ length: 16 }, (_, n) => n);
  const STRIPES = BALLS.filter((n) => n > 8);
  const RAIL = 120;
</script>

<script lang="ts">
  import { locale } from "#lib/locale.svelte.ts";
  import type { ReplayView } from "#lib/types.ts";
  import { pocketName } from "./strokes.ts";

  /** The table from above, in millimetres (y up, as the game has it), and
   * the balls where `pos` puts them. */
  let { table, pos }: { table: ReplayView["table"]; pos: Spot[] } = $props();

  const { t, tf } = locale;
  const uid = $props.id();
  const R = $derived(table.ball_radius);
  const L = $derived(table.length);
  const Wd = $derived(table.width);
  const vb = $derived([-L / 2 - RAIL, -Wd / 2 - RAIL, L + 2 * RAIL, Wd + 2 * RAIL] as const);
  const diamonds = $derived.by(() => {
    const out: [number, number][] = [];
    for (let k = 1; k < 8; k++) if (k !== 4) for (const sy of [-1, 1]) out.push([-L / 2 + (k * L) / 8, sy * (Wd / 2 + RAIL * 0.62)]);
    for (let k = 1; k < 4; k++) for (const sx of [-1, 1]) out.push([sx * (L / 2 + RAIL * 0.62), -Wd / 2 + (k * Wd) / 4]);
    return out;
  });
</script>

<svg viewBox={vb.join(" ")} class="table-svg" role="img" aria-label={t("The table from above")}>
  <defs>
    {#each STRIPES as n (n)}
      <clipPath id="{uid}-b{n}"><circle r={R} /></clipPath>
    {/each}
  </defs>
  <rect x={vb[0]} y={vb[1]} width={vb[2]} height={vb[3]} rx={70} class="t-rail" />
  <rect x={-L / 2 - 38} y={-Wd / 2 - 38} width={L + 76} height={Wd + 76} rx={18} class="t-cushion" />
  <rect x={-L / 2} y={-Wd / 2} width={L} height={Wd} class="t-cloth" />
  <line x1={-L / 4} x2={-L / 4} y1={-Wd / 2} y2={Wd / 2} class="t-string" />
  <circle cx={L / 4} cy={0} r={7} class="t-spot" />
  {#each diamonds as [x, y], k (k)}<circle cx={x} cy={y} r={7} class="t-diamond" />{/each}
  {#each table.cushions as c, k (k)}<line x1={c[0]} y1={-c[1]} x2={c[2]} y2={-c[3]} class="t-jaw" />{/each}
  {#each table.pockets as p (p.name)}
    <circle cx={p.x} cy={-p.y} r={p.r} class="t-pocket"><title>{pocketName(p.name)}</title></circle>
  {/each}
  {#each BALLS as n (n)}
    {@const p = pos[n]}
    <g class="ball" transform={p ? `translate(${p[0]},${-p[1]})` : undefined} visibility={p ? undefined : "hidden"}>
      {#if n > 8}
        <circle r={R} fill="#f4efe2" />
        <rect x={-R} y={-R * 0.55} width={2 * R} height={R * 1.1} fill={ballColor(n)} clip-path="url(#{uid}-b{n})" />
      {:else}
        <circle r={R} fill={ballColor(n)} />
      {/if}
      <circle r={R} class="ball-edge" />
      {#if n > 0}
        <circle r={R * 0.5} class="ball-disc" />
        <text y={R * 0.22} text-anchor="middle" class="ball-num">{n}</text>
      {/if}
      <title>{n === 0 ? t("Cue ball") : tf("The {n}", { n })}</title>
    </g>
  {/each}
</svg>
