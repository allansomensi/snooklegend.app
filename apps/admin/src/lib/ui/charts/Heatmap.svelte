<script lang="ts">
  /** A grid of shades (rows × columns), each cell with its tip. */
  let { rows, cols, value, tip, level, label }: {
    rows: { key: number; label: string }[];
    cols: { key: number; label: string }[];
    value: (r: number, c: number) => string;
    tip: (r: number, c: number) => string;
    level: (r: number, c: number) => number;
    label: string;
  } = $props();
</script>

<div class="table-wrap">
  <table class="heatmap" aria-label={label}>
    <thead>
      <tr>
        <th></th>
        {#each cols as c (c.key)}<th scope="col">{c.label}</th>{/each}
      </tr>
    </thead>
    <tbody>
      {#each rows as r (r.key)}
        <tr>
          <th scope="row">{r.label}</th>
          {#each cols as c (c.key)}<td class={"hm l" + level(r.key, c.key)} title={tip(r.key, c.key)}>{value(r.key, c.key)}</td>{/each}
        </tr>
      {/each}
    </tbody>
  </table>
</div>
