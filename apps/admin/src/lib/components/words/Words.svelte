<script lang="ts">
  import { History, WholeWord, X } from "@lucide/svelte";
  import type { Snippet } from "svelte";
  import { api } from "#lib/api.ts";
  import { dialogs } from "#lib/dialogs.svelte.ts";
  import { locale } from "#lib/locale.svelte.ts";
  import { DebouncedParam, param, setParams } from "#lib/params.svelte.ts";
  import { useRefresh } from "#lib/query.svelte.ts";
  import { attempt } from "#lib/toasts.svelte.ts";
  import type { BannedWord } from "#lib/types.ts";
  import Btn from "#lib/ui/Btn.svelte";
  import Card from "#lib/ui/Card.svelte";
  import CardHead from "#lib/ui/CardHead.svelte";
  import Empty from "#lib/ui/Empty.svelte";
  import PersonLink from "#lib/ui/PersonLink.svelte";
  import Segmented from "#lib/ui/Segmented.svelte";
  import TimeAgo from "#lib/ui/TimeAgo.svelte";
  import AddWord from "./AddWord.svelte";
  import CheckBox from "./CheckBox.svelte";
  import { LANGS, langName } from "./langs.ts";

  /** The banned words, by language (filtered by the address's `lang` and
   * `q`), with the tester, the form to add one and the staff's latest. */
  let { words, max }: { words: BannedWord[]; max: number } = $props();

  const { t, tn, tf, fmtNum } = locale;
  const refresh = useRefresh();
  const search = new DebouncedParam("q", 200);
  const lang = $derived(param("lang", "all"));
  const term = $derived(param("q").toLowerCase());
  const langs = $derived([...new Set([...LANGS.map(([c]) => c), ...words.map((w) => w.lang)])]);
  const list = $derived(
    words.filter((w) => (lang === "all" || w.lang === lang) && (!term || w.word.includes(term))).toSorted((a, b) => a.word.localeCompare(b.word)),
  );
  // The list in groups, one per language, in the order of the filter.
  const groups = $derived(langs.map((c) => [c, list.filter((w) => w.lang === c)] as const).filter(([, ws]) => ws.length));
  const added = $derived(words.filter((w) => w.added_by).toSorted((a, b) => b.added_at - a.added_at));
  const filter = $derived<[string, string, number][]>([
    ["all", t("All"), words.length],
    ...langs.map((c): [string, string, number] => [c, langName(c), words.filter((w) => w.lang === c).length]),
  ]);

  async function remove(w: BannedWord, details: Snippet) {
    const ok = await dialogs.confirm({
      title: t("Take this word off the list?"),
      text: t("Players can write it again at once."),
      confirm: t("Remove"),
      tone: "warning",
      details,
    });
    if (ok && (await attempt(() => api("/words/remove", { method: "POST", body: { word: w.word, lang: w.lang } }), t("Word removed.")))) void refresh();
  }
</script>

<div class="stack">
  <CheckBox />
  <div class="grid-aside">
    <Card>
      <CardHead title={t("The list")} sub={tn(words.length, "{n} word or phrase", "{n} words or phrases")} icon={WholeWord}>
        <input class="input mod-find" type="search" placeholder={t("Find a word")} aria-label={t("Find a word")} value={search.value}
          oninput={(e) => search.set(e.currentTarget.value)} />
      </CardHead>
      <div class="card-body toolbar-in mod-langbar">
        <Segmented name={t("Language")} value={lang} onChange={(v) => setParams({ lang: v === "all" ? null : v })} options={filter} />
      </div>
      {#if groups.length}
        <div class="mod-langs">
          {#each groups as [c, ws] (c)}
            <section class="mod-lang" aria-label={langName(c)}>
              <div class="mod-lang-head">
                <h4>{langName(c)}</h4>
                {#if c === "*"}<span class="faint">{t("Refused whatever the language")}</span>{:else}<span class="mono faint">{c}</span>{/if}
                <span class="mod-lang-n num">{fmtNum(ws.length)}</span>
              </div>
              <ul class="mod-words">
                {#each ws as w (w.lang + ":" + w.word)}
                  {#snippet removing()}<div class="preview-box"><b>{w.word}</b> · {langName(w.lang)}</div>{/snippet}
                  <li class={["mod-word", w.added_by && "added"]} title={w.added_by ? tf("Added by {name}", { name: w.added_by }) : t("the starting list")}>
                    <span class="mod-word-text">{w.word}</span>
                    <Btn label={tf("Remove “{word}”", { word: w.word })} kind="sm ghost" icon={X} iconOnly onclick={() => void remove(w, removing)} />
                  </li>
                {/each}
              </ul>
            </section>
          {/each}
        </div>
      {:else}
        <Empty icon={WholeWord} title={term ? t("No word matches") : t("No word in this language")} text={term ? t("Try another spelling, or every language.") : null} />
      {/if}
      <div class="pager">
        <span class="num">{fmtNum(list.length)} / {fmtNum(words.length)}</span>
        {#if added.length}
          <span class="mod-legend">
            <i aria-hidden="true"></i>
            {t("Added by the staff")}
          </span>
        {/if}
      </div>
    </Card>
    <div class="stack">
      <AddWord {max} defaultLang={lang === "all" ? "pt" : lang} />
      {#if added.length}
        <Card>
          <CardHead title={t("Added by the staff")} sub={t("The newest first")} icon={History} />
          <ul class="mod-added">
            {#each added.slice(0, 6) as w (w.lang + ":" + w.word)}
              <li>
                <span class="mod-added-word">
                  <b>{w.word}</b>
                  <span class="faint">{langName(w.lang)}</span>
                </span>
                <span class="mod-added-by">
                  <PersonLink name={w.added_by} avatar={false} />
                  <span class="faint"><TimeAgo at={w.added_at} /></span>
                </span>
              </li>
            {/each}
          </ul>
        </Card>
      {/if}
      <Card class="inset flat">
        <div class="card-body mod-how">
          <b>{t("How matching works")}</b>
          <ul>
            <li>{t("By whole words, so innocent words that contain one are not refused.")}</li>
            <li>{t("It sees through case, accents, repeated letters, spaced or dotted letters (p.u.t.a) and leetspeak (Z0NK).")}</li>
            <li>{t("Words glued together get through: list those forms too.")}</li>
            <li>{t("Every list applies to everyone: the server doesn't know a line's language.")}</li>
          </ul>
        </div>
      </Card>
    </div>
  </div>
</div>
