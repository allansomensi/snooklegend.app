<script lang="ts">
  import { fromLocalInput, toLocalInput, zoneLabel } from "#lib/events.ts";
  import { locale } from "#lib/locale.svelte.ts";
  import "#lib/styles/ops.css";
  import type { QuickPick } from "./schedule.ts";

  /** Two datetime fields (the viewer's time zone) and quick picks. */
  let { starts, ends, onChange, presets, idPrefix, invalid = false }: {
    starts: string;
    ends: string;
    onChange: (starts: string, ends: string) => void;
    presets?: QuickPick[] | undefined;
    idPrefix: string;
    /** The fields are what is wrong (shown red). */
    invalid?: boolean;
  } = $props();

  const { t, tf, fmtDuration } = locale;
  const a = $derived(fromLocalInput(starts));
  const b = $derived(fromLocalInput(ends));
</script>

<div class="ops-range">
  <div class="ops-range-head">
    <span class="label">{t("When")}</span>
    {#if presets?.length}
      <div class="chips" role="group" aria-label={t("Quick picks")}>
        {#each presets as [label, go] (label)}
          {@const [x, y] = go()}
          {@const on = a === x && b === y}
          <button type="button" class={["chip", on && "on"]} aria-pressed={on} onclick={() => onChange(toLocalInput(x), toLocalInput(y))}>{label}</button>
        {/each}
      </div>
    {/if}
  </div>
  <div class="grid-2">
    <div class="field">
      <label class="label" for={idPrefix + "-s"}>{t("Starts")}</label>
      <input id={idPrefix + "-s"} class={["input", invalid && "invalid"]} type="datetime-local" value={starts} oninput={(e) => onChange(e.currentTarget.value, ends)} />
    </div>
    <div class="field">
      <label class="label" for={idPrefix + "-e"}>{t("Ends")}</label>
      <input id={idPrefix + "-e"} class={["input", invalid && "invalid"]} type="datetime-local" value={ends} oninput={(e) => onChange(starts, e.currentTarget.value)} />
    </div>
  </div>
  <div class="hint">
    {a && b && b > a ? tf("Lasts {length}.", { length: fmtDuration(b - a) }) + " " : ""}{tf("Times in your time zone ({zone}).", { zone: zoneLabel() })}
  </div>
</div>
