<script lang="ts">
  import { Dialog } from "bits-ui";
  import { api, ApiError } from "#lib/api.ts";
  import { locale } from "#lib/locale.svelte.ts";
  import type { ReplayView } from "#lib/types.ts";
  import AlertBox from "#lib/ui/AlertBox.svelte";
  import Spinner from "#lib/ui/Spinner.svelte";
  import ReplayPlayer from "./ReplayPlayer.svelte";
  import "#lib/styles/business.css";
  import "#lib/styles/modes.css";

  /** A game, stored or being played, replayed from above: the table, the
   * strokes one by one, and what happened in each. */
  let { path, fallback, onClose }: { path: string; fallback?: string | undefined; onClose: () => void } = $props();

  const { t } = locale;
  let data = $state.raw<ReplayView | null>(null);
  let error = $state<string | null>(null);
  let wait: HTMLDivElement | null = $state(null);

  /** The game at `at`, else at `or` when `at` has none (the error is then
   * `at`'s). */
  async function load(at: string, or: string | undefined, signal: AbortSignal): Promise<ReplayView> {
    try {
      return await api<ReplayView>(at, { signal });
    } catch (e) {
      if (!(e instanceof ApiError && e.status === 404 && or)) throw e;
      try {
        return await api<ReplayView>(or, { signal });
      } catch {
        throw e;
      }
    }
  }

  $effect(() => {
    const ctl = new AbortController();
    load(path, fallback, ctl.signal).then(
      (d) => (data = d),
      (e: unknown) => {
        if (!ctl.signal.aborted) error = e instanceof Error ? e.message : String(e);
      },
    );
    return () => ctl.abort();
  });

  /** The keyboard moves to the button that closes the window when the game
   * couldn't be opened. */
  const focus = (el: HTMLElement) => el.focus();
</script>

<Dialog.Root open onOpenChange={(open) => !open && onClose()}>
  <Dialog.Portal>
    <Dialog.Overlay class="viewer">
      <Dialog.Content
        class="viewer-card card adm-viewer"
        onOpenAutoFocus={(e) => {
          // The keyboard moves into the viewer while it loads (once the
          // window is drawn).
          e.preventDefault();
          setTimeout(() => wait?.focus(), 0);
        }}
      >
        {#if data}
          <ReplayPlayer {data} {onClose} />
        {:else}
          <Dialog.Title class="sr-only">{t("Replay")}</Dialog.Title>
          {#if error}
            <div class="adm-v-error">
              <AlertBox tone="danger" title={t("The game couldn't be opened")} text={error} />
              <div class="row">
                <button {@attach focus} type="button" class="btn" onclick={onClose}>{t("Close")}</button>
              </div>
            </div>
          {:else}
            <div bind:this={wait} class="viewer-wait adm-v-wait" role="status" tabindex="-1">
              <Spinner />
              {t("Rebuilding the game…")}
            </div>
          {/if}
        {/if}
      </Dialog.Content>
    </Dialog.Overlay>
  </Dialog.Portal>
</Dialog.Root>
