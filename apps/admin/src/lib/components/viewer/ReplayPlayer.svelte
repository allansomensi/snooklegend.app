<script lang="ts" module>
  import type { Spot } from "./ReplayTable.svelte";

  const SPEEDS: [string, string][] = [["0.25", "¼×"], ["0.5", "½×"], ["1", "1×"], ["2", "2×"], ["4", "4×"]];

  /** A frame lists only what moved: [ball, x, y, ball, x, y…], null once a
   * ball has left the table. */
  function applyFrame(pos: Spot[], frame: (number | null)[]) {
    for (let i = 0; i + 2 < frame.length; i += 3) {
      const ball = frame[i];
      const x = frame[i + 1];
      const y = frame[i + 2];
      if (typeof ball !== "number") continue;
      pos[ball] = typeof x === "number" && typeof y === "number" ? [x, y] : null;
    }
  }
</script>

<script lang="ts">
  import { ChevronLeft, ChevronRight, Download, Pause, Play, X } from "@lucide/svelte";
  import { Dialog } from "bits-ui";
  import { downloadReplay } from "#lib/download.ts";
  import { gameEnd } from "#lib/games.ts";
  import { locale } from "#lib/locale.svelte.ts";
  import { attempt } from "#lib/toasts.svelte.ts";
  import type { ReplayView } from "#lib/types.ts";
  import AlertBox from "#lib/ui/AlertBox.svelte";
  import Badge from "#lib/ui/Badge.svelte";
  import Btn from "#lib/ui/Btn.svelte";
  import RulesBadge from "#lib/ui/RulesBadge.svelte";
  import ReplayTable from "./ReplayTable.svelte";
  import StrokeList from "./StrokeList.svelte";
  import { isFoulStroke, strokeDetails, strokeSummary } from "./strokes.ts";

  /** The replay of a game: the table, the controls (keyboard included), what
   * the current stroke did, and the list of strokes. */
  let { data, onClose }: { data: ReplayView; onClose: () => void } = $props();

  const { t, tf, tn, fmtDate } = locale;
  const m = $derived(data.match);
  const names = $derived(m.players);
  const strokes = $derived(data.strokes);

  // Where the replay is: the stroke (`strokes.length` once the game is
  // over), and how many of its frames were played. The balls' places follow.
  let k = $state(0);
  let f = $state(0);
  let playing = $state(false);
  let speed = $state("1");
  // The clock of the animation, outside the page's state.
  let acc = 0;
  let last = 0;
  let raf = 0;
  let hold: ReturnType<typeof setTimeout> | undefined;
  let scrub: HTMLInputElement | null = $state(null);

  const frames = (at: number) => strokes[at]?.frames ?? [];
  const pos = $derived.by(() => {
    const p: Spot[] = (strokes[k]?.start ?? data.end).map((s) => (s ? [s[0], s[1]] : null));
    for (const frame of frames(k).slice(0, f)) applyFrame(p, frame);
    return p;
  });

  function seek(toK: number, toF: number) {
    k = Math.max(0, Math.min(toK, strokes.length));
    f = Math.max(0, Math.min(toF, frames(k).length));
  }

  function pause() {
    playing = false;
    cancelAnimationFrame(raf);
    clearTimeout(hold);
  }

  function loop(now: number) {
    if (!playing) return;
    const dt = last ? Math.min(0.1, (now - last) / 1000) : 0;
    last = now;
    acc += dt * data.fps * Number(speed);
    const n = frames(k).length;
    const step = Math.min(Math.floor(acc), n - f);
    if (step > 0) {
      f += step;
      acc -= step;
    }
    if (f >= n) {
      acc = 0;
      if (k >= strokes.length) {
        pause();
        return;
      }
      // A short rest between strokes, as at a table.
      clearTimeout(hold);
      hold = setTimeout(() => {
        if (!playing) return;
        seek(k + 1, 0);
        last = 0;
        raf = requestAnimationFrame(loop);
      }, 650 / Number(speed));
      return;
    }
    raf = requestAnimationFrame(loop);
  }

  function play() {
    if (k >= strokes.length) seek(0, 0);
    playing = true;
    last = 0;
    acc = 0;
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(loop);
  }

  const toggle = () => (playing ? pause() : play());

  function stepFrame(d: number) {
    pause();
    if (d > 0) {
      if (f < frames(k).length) seek(k, f + 1);
      else if (k < strokes.length) seek(k + 1, 0);
    } else if (f > 0) seek(k, f - 1);
    else if (k > 0) seek(k - 1, frames(k - 1).length);
  }

  function stepStroke(d: number) {
    pause();
    if (d < 0 && f > 0) seek(k, 0);
    else seek(k + d, 0);
  }

  function pick(at: number) {
    pause();
    seek(at, 0);
  }

  $effect(() => () => {
    cancelAnimationFrame(raf);
    clearTimeout(hold);
  });

  function onkeydown(e: KeyboardEvent) {
    // Already handled (Enter or Space on a stroke of the list).
    if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey) return;
    const el = e.target;
    const field = el instanceof HTMLInputElement || el instanceof HTMLSelectElement || el instanceof HTMLTextAreaElement;
    if (field && el !== scrub) return;
    if (e.key === " ") {
      // A focused button would "click" on Space too: the shortcut wins.
      e.preventDefault();
      toggle();
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      stepStroke(-1);
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      stepStroke(1);
    } else if (e.key === ",") stepFrame(-1);
    else if (e.key === ".") stepFrame(1);
  }

  const over = $derived(
    data.over
      ? tf("{name} won ({how})", { name: names[data.over.winner] || "?", how: gameEnd(data.over.reason) })
      : m.live ? t("still being played") : t("unfinished"),
  );
  const cur = $derived(strokes[k]);
  const frameCount = $derived(frames(k).length);
  const matchId = $derived(m.id);

  /** The keyboard starts on "Play". */
  const focus = (el: HTMLElement) => el.focus();
</script>

<!-- The shortcuts work wherever the keyboard is in the viewer. -->
<!-- svelte-ignore a11y_no_static_element_interactions -->
<div class="viewer-inner adm-v" {onkeydown}>
  <div class="viewer-head adm-v-head">
    <div class="viewer-title adm-v-title">
      <Dialog.Title class="adm-v-names">
        {#snippet child({ props })}
          <h2 {...props}>
            <span class="seat0">{names[0]}</span>
            <span class="adm-v-x">×</span>
            <span class="seat1">{names[1]}</span>
          </h2>
        {/snippet}
      </Dialog.Title>
      <span class="adm-v-meta">
        <RulesBadge rules={data.rules} long />
        {#if m.live}
          <Badge kind="success dot">{t("Live")}</Badge>
        {:else if m.rated}
          <Badge kind="accent">{t("Rated")}</Badge>
        {:else}
          <Badge>{t("Casual")}</Badge>
        {/if}
        <span>{m.live ? t("so far") : fmtDate(m.at)}</span>
        {#if matchId}<span class="mono">#{matchId}</span>{/if}
      </span>
    </div>
    <div class="adm-v-actions">
      {#if matchId && !m.live}
        <Btn label={t("Download")} kind="sm" icon={Download} onclick={() => void attempt(() => downloadReplay(matchId))} />
      {/if}
      <Btn label={t("Close") + " (Esc)"} kind="ghost" icon={X} iconOnly onclick={onClose} />
    </div>
  </div>
  <div class="viewer-body adm-v-body">
    <div class="viewer-stage adm-v-stage">
      <div class="adm-v-table">
        <ReplayTable table={data.table} {pos} />
      </div>
      <input
        bind:this={scrub}
        type="range"
        min={0}
        max={frameCount}
        value={f}
        class="scrub adm-v-scrub"
        aria-label={t("Position in the stroke")}
        disabled={frameCount === 0}
        oninput={(e) => {
          pause();
          seek(k, Number(e.currentTarget.value));
        }}
      />
      <div class="viewer-controls adm-v-controls">
        <div class="adm-v-transport" role="group" aria-label={t("Replay")}>
          <Btn label={t("Previous stroke") + " (←)"} icon={ChevronLeft} iconOnly disabled={k === 0 && f === 0} onclick={() => stepStroke(-1)} />
          <button type="button" class="btn" title={t("One frame back") + " (,)"} aria-label={t("One frame back")} onclick={() => stepFrame(-1)}>‹</button>
          <button
            {@attach focus}
            type="button"
            class="btn primary play"
            title={t("Play or pause") + " (" + t("Space") + ")"}
            aria-pressed={playing}
            onclick={toggle}
          >
            {#if playing}<Pause class="icon" aria-hidden="true" />{:else}<Play class="icon" aria-hidden="true" />{/if}
            {playing ? t("Pause") : t("Play")}
          </button>
          <button type="button" class="btn" title={t("One frame forward") + " (.)"} aria-label={t("One frame forward")} onclick={() => stepFrame(1)}>›</button>
          <Btn label={t("Next stroke") + " (→)"} icon={ChevronRight} iconOnly disabled={k >= strokes.length} onclick={() => stepStroke(1)} />
        </div>
        <span class="adm-v-count">
          {cur ? tf("Stroke {n} of {total}", { n: k + 1, total: strokes.length }) : t("End of the game")}
        </span>
        <select class="select" aria-label={t("Speed")} bind:value={speed}>
          {#each SPEEDS as [v, label] (v)}<option value={v}>{label}</option>{/each}
        </select>
      </div>
      <div class={["viewer-status adm-v-status", cur && isFoulStroke(cur) && "foul"]}>
        {#if cur}
          {@const [who, what] = strokeSummary(cur, names)}
          <div class="adm-v-line">
            <b class={"adm-v-who seat" + cur.seat}>{who}</b>
            <span>{what}</span>
          </div>
          <div class="muted details">{strokeDetails(cur, data.rules).join(" · ")}</div>
        {:else}
          <div class="adm-v-line">
            <b>{t("End of the game")}</b>
            <span>{over}</span>
          </div>
        {/if}
      </div>
    </div>
    <div class="viewer-side adm-v-side">
      <div class="side-head adm-v-side-head">
        <b>{tn(strokes.length, "{n} stroke", "{n} strokes")}</b>
        <span>{over}</span>
      </div>
      <StrokeList {strokes} {names} current={k} follow={playing} onPick={pick} />
      <div class="adm-v-keys" aria-hidden="true">
        <span><kbd>{t("Space")}</kbd>{t("Play or pause")}</span>
        <span><kbd>←</kbd><kbd>→</kbd>{t("Strokes")}</span>
        <span><kbd>,</kbd><kbd>.</kbd>{t("Frames")}</span>
      </div>
    </div>
  </div>
  {#if data.error}<AlertBox tone="warning" title={t("The replay stops early")} text={data.error} />{/if}
</div>
