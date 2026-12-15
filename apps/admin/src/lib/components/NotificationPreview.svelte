<script lang="ts">
  import { PREVIEW_LANGS } from "#lib/inbox.ts";
  import { locale } from "#lib/locale.svelte.ts";
  import "#lib/styles/ops.css";
  import type { Preview, PreviewLang } from "#lib/types.ts";
  import Segmented from "#lib/ui/Segmented.svelte";
  import InboxCard from "./InboxCard.svelte";

  /**
   * What the player will see in their inbox, worded as the game words it in
   * each of its languages (the staff's own text comes through as written):
   * its title and text, whether it asks to confirm reading it, how long it
   * stays pinned, and its button. With `players` in the preview, each
   * player's (annul a game, end one: two; annul a doubles game: four, in
   * `names`' order, a team to a row).
   */
  let { preview, names }: { preview: Preview; names?: string[] | undefined } = $props();
  const { t, tf } = locale;

  const LANG_NAMES: Record<PreviewLang, string> = { pt: "Português", en: "English", es: "Español" };
  /** The portal's language as the game's ("pt-BR" → "pt"). */
  const gameLang = (lang: string): PreviewLang => (lang.startsWith("pt") ? "pt" : lang.startsWith("es") ? "es" : "en");

  let shown = $state<PreviewLang>(gameLang(locale.lang));
  const each = $derived(preview.players && preview.players.length >= 2 ? preview.players : null);
  // Two players: each is told about the other (seat 0's names seat 1 as the
  // opponent). More: the names given (the opponent is a team).
  const to = (k: number) =>
    (each?.length === 2 ? each[1 - k]?.notification.opponent : null) || names?.[k] || tf("Player {n}", { n: k + 1 });
</script>

<section class="notif-preview" aria-label={t("What the player will see")} aria-live="polite">
  <div class="row between">
    <span class="np-label">{each ? t("What each player will see") : t("What the player will see")}</span>
    <Segmented name={t("Language")} value={shown} onChange={(l) => (shown = l)} options={PREVIEW_LANGS.map((l): [PreviewLang, string] => [l, LANG_NAMES[l]])} />
  </div>
  {#if each}
    <div class="np-pair">
      {#each each as p, k (k)}
        <div class="stack">
          <span class="faint">{tf("To {name}", { name: to(k) })}</span>
          <InboxCard {p} lang={shown} />
        </div>
      {/each}
    </div>
  {:else}
    <InboxCard p={preview} lang={shown} />
  {/if}
</section>
