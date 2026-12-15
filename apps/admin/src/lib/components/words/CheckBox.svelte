<script lang="ts">
  import { Ban, CircleCheck, Info, SearchCheck } from "@lucide/svelte";
  import { createQuery } from "@tanstack/svelte-query";
  import { api } from "#lib/api.ts";
  import { locale } from "#lib/locale.svelte.ts";
  import { debounced } from "#lib/params.svelte.ts";
  import type { WordCheck } from "#lib/types.ts";
  import AlertBox from "#lib/ui/AlertBox.svelte";
  import Card from "#lib/ui/Card.svelte";
  import CardHead from "#lib/ui/CardHead.svelte";
  import Spinner from "#lib/ui/Spinner.svelte";
  import { langName } from "./langs.ts";

  /** "Would this message be refused?" as you type. */
  const { t, tf } = locale;
  let text = $state("");
  const typed = $derived(text.trim());
  const term = debounced(() => typed, 300);
  const check = createQuery(() => {
    const q = term.current;
    return {
      queryKey: ["/words/preview", q],
      queryFn: ({ signal }) => api<WordCheck>("/words/preview", { method: "POST", body: { text: q }, signal }),
      enabled: !!q,
      staleTime: 30_000,
    };
  });
  // The answer for what is typed now (not for the words before).
  const current = $derived(!!term.current && term.current === typed);
  const r = $derived(current ? check.data : undefined);
  const hit = (tok: string) => !!r?.word && r.word.split(" ").includes(tok);
</script>

<Card class="mod-tester">
  <CardHead title={t("Would this message be refused?")} sub={t("Nothing is sent to anyone: the server only checks it.")} icon={SearchCheck} />
  <div class="card-body mod-tester-body">
    <textarea class="textarea" rows={3} aria-label={t("A message to try")} placeholder={t("Type a message as a player would")} bind:value={text}></textarea>
    <div class="mod-verdict" aria-live="polite">
      {#if !typed}
        <div class="mod-verdict-idle">
          <Info class="icon" aria-hidden="true" />
          <span>{t("Type above: the answer shows here, with the words as the server reads them.")}</span>
        </div>
      {:else if check.isError && current}
        <AlertBox tone="warning" title={check.error.message} />
      {:else if !r}
        <span class="row muted"><Spinner />{t("Checking…")}</span>
      {:else}
        {#if r.blocked}
          <div class="mod-verdict-head danger">
            <Ban class="icon" aria-hidden="true" />
            <div>
              <b>{tf("Refused: “{word}”", { word: r.word || "?" })}</b>
              <span>{tf("On the list of {lang}.", { lang: langName(r.lang || "*") })}</span>
            </div>
          </div>
        {:else}
          <div class="mod-verdict-head success">
            <CircleCheck class="icon" aria-hidden="true" />
            <div>
              <b>{t("It gets through")}</b>
              <span>{t("No word on the lists.")}</span>
            </div>
          </div>
        {/if}
        {#if r.tokens.length}
          <div class="mod-tokens">
            <span class="hint">{t("The words as they are matched")}</span>
            <ul>
              {#each r.tokens as tok, k (k)}
                <li class={{ hit: hit(tok) }}>
                  {#if hit(tok)}<Ban class="icon" aria-hidden="true" />{/if}
                  {tok}
                </li>
              {/each}
            </ul>
          </div>
        {/if}
      {/if}
    </div>
  </div>
</Card>
