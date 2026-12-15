<script lang="ts">
  import { Plus, ShieldAlert } from "@lucide/svelte";
  import { api } from "#lib/api.ts";
  import Counter from "#lib/components/Counter.svelte";
  import { charCount } from "#lib/format.ts";
  import { msg } from "#lib/i18n/index.ts";
  import { locale } from "#lib/locale.svelte.ts";
  import { useRefresh } from "#lib/query.svelte.ts";
  import { toast } from "#lib/toasts.svelte.ts";
  import AlertBox from "#lib/ui/AlertBox.svelte";
  import Btn from "#lib/ui/Btn.svelte";
  import { Busy } from "#lib/ui/busy.svelte.ts";
  import Card from "#lib/ui/Card.svelte";
  import CardHead from "#lib/ui/CardHead.svelte";
  import { LANGS } from "./langs.ts";

  /** A word or a phrase for one language's list (or every language's). */
  let { max, defaultLang }: { max: number; defaultLang: string } = $props();

  const CHOICES: [string, string][] = [...LANGS, ["other", msg("Another…")]];
  /** A language's code ("pt", "pt-PT"), or "*" for every language. */
  const LANG_CODE = /^(\*|[a-z]{2,3}(-[A-Za-z]{2,4})?)$/;
  const { t } = locale;
  const id = $props.id();
  const refresh = useRefresh();
  const adding = new Busy();
  let word = $state("");
  // The list's language when the card is drawn; the chips change it after.
  // svelte-ignore state_referenced_locally
  let lang = $state(defaultLang);
  let other = $state("");
  let error = $state<string | null>(null);
  const code = $derived(lang === "other" ? other.trim() : lang);
  const n = $derived(charCount(word.trim()));

  /** What keeps the word from being sent, or null. */
  function problem(): string | null {
    if (!word.trim()) return t("Write the word.");
    if (n > max) return t("That word is too long.");
    if (!LANG_CODE.test(code)) return t("Give a language code (pt, en, es…) or *.");
    return null;
  }

  const add = () =>
    adding.run(async () => {
      error = problem();
      if (error) return;
      try {
        await api("/words", { method: "POST", body: { word: word.trim(), lang: code } });
        toast(t("Word added."));
        word = "";
        void refresh();
      } catch (e) {
        error = e instanceof Error ? e.message : String(e);
      }
    });

  function onkeydown(e: KeyboardEvent) {
    if (e.key !== "Enter") return;
    e.preventDefault();
    void add();
  }
</script>

<Card>
  <CardHead title={t("Add a word or a phrase")} icon={Plus} />
  <div class="card-body stack mod-add">
    <div class="field">
      <label class="label" for={id + "-w"}>
        <span>{t("Word or phrase")}</span>
        <Counter {n} {max} />
      </label>
      <input id={id + "-w"} class={["input", error && !word.trim() && "invalid"]} bind:value={word} {onkeydown} />
    </div>
    <div class="field">
      <span class="label">{t("Language")}</span>
      <div class="chips" role="radiogroup" aria-label={t("Language")}>
        {#each CHOICES as [c, label] (c)}
          <button type="button" role="radio" aria-checked={lang === c} class={["chip", lang === c && "on"]} onclick={() => (lang = c)}>{t(label)}</button>
        {/each}
      </div>
      {#if lang === "other"}<input class="input" placeholder="fr, it, pt-PT…" aria-label={t("Language code")} bind:value={other} />{/if}
    </div>
    {#if error}<AlertBox tone="danger" title={error} />{/if}
    <div class="mod-add-foot">
      <Btn label={t("Add to the list")} kind="primary" icon={Plus} busy={adding.busy} onclick={() => void add()} />
      <span class="hint mod-add-hint"><ShieldAlert class="icon" aria-hidden="true" />{t("Players are told which word made a text be refused.")}</span>
    </div>
  </div>
</Card>
