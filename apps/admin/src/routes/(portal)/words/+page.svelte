<script lang="ts">
  import Words from "#lib/components/words/Words.svelte";
  import { locale } from "#lib/locale.svelte.ts";
  import { apiQuery } from "#lib/query.svelte.ts";
  import "#lib/styles/moderation.css";
  import type { BannedWord } from "#lib/types.ts";
  import Loaded from "#lib/ui/Loaded.svelte";
  import PageHead from "#lib/ui/PageHead.svelte";
  import Updated from "#lib/ui/Updated.svelte";
  import { updatedAt } from "#lib/updated.ts";

  /** The words refused in what players write, by language. */
  const { t } = locale;
  const q = apiQuery<{ words: BannedWord[]; max_word: number }>(() => "/words");
</script>

<div>
  <PageHead title={t("Banned words")} sub={t("Refused in the chats, status messages, notes, presents' messages and new usernames")}>
    <Updated at={updatedAt(q)} onRefresh={() => void q.refetch()} />
  </PageHead>
  <Loaded queries={[q]}>
    {#snippet children([d])}<Words words={d.words} max={d.max_word} />{/snippet}
  </Loaded>
</div>
