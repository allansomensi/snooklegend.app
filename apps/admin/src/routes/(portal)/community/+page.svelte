<script lang="ts">
  import { Megaphone, Pin } from "@lucide/svelte";
  import AnnounceDialog from "#lib/components/community/AnnounceDialog.svelte";
  import BoardNotes from "#lib/components/community/BoardNotes.svelte";
  import NoteDialog from "#lib/components/community/NoteDialog.svelte";
  import Seeks from "#lib/components/community/Seeks.svelte";
  import SentLately from "#lib/components/community/SentLately.svelte";
  import WelcomeMessage from "#lib/components/community/WelcomeMessage.svelte";
  import { dialogs } from "#lib/dialogs.svelte.ts";
  import { locale } from "#lib/locale.svelte.ts";
  import { apiQuery } from "#lib/query.svelte.ts";
  import "#lib/styles/ops.css";
  import type { AuditEntry, BoardNote, Overview, Seek } from "#lib/types.ts";
  import Btn from "#lib/ui/Btn.svelte";
  import Loaded from "#lib/ui/Loaded.svelte";
  import PageHead from "#lib/ui/PageHead.svelte";
  import Updated from "#lib/ui/Updated.svelte";
  import { updatedAt } from "#lib/updated.ts";

  /** What players read in the lounge: the board, the announcements, the
   * welcome message and the players' "looking for a game" notes. */
  const { t } = locale;
  // For the welcome message (the top bar keeps the overview fresh).
  const overview = apiQuery<Overview>(() => "/overview");
  const board = apiQuery<{ notes: BoardNote[] }>(() => "/board");
  const seeks = apiQuery<{ notes: Seek[] }>(() => "/seeks", () => ({ refetchInterval: 30_000 }));
  const sent = apiQuery<{ entries: AuditEntry[] }>(() => "/audit?action=announce");
  const announce = () => dialogs.open(AnnounceDialog, {});
  const putUp = () => dialogs.open(NoteDialog, {});
  const refetch = () => [board, seeks, sent, overview].forEach((q) => void q.refetch());
</script>

<div>
  <PageHead title={t("Board & announcements")} sub={t("What players read in the lounge: the board, announcements and the welcome message")}>
    <Updated at={updatedAt(board, seeks)} onRefresh={refetch} />
    <Btn label={t("Send an announcement")} icon={Megaphone} onclick={announce} />
    <Btn label={t("Put up a note")} kind="primary" icon={Pin} onclick={putUp} />
  </PageHead>
  <div class="grid-main-side">
    <Loaded queries={[board]}>
      {#snippet children([b])}<BoardNotes notes={b.notes} onNew={putUp} />{/snippet}
    </Loaded>
    <div class="stack">
      <Loaded queries={[overview]}>
        {#snippet children([o])}<WelcomeMessage motd={o.motd} />{/snippet}
      </Loaded>
      <Loaded queries={[sent]}>
        {#snippet children([s])}<SentLately entries={s.entries} onNew={announce} />{/snippet}
      </Loaded>
    </div>
  </div>
  <section class="section">
    <Loaded queries={[seeks]}>
      {#snippet children([s])}<Seeks notes={s.notes} />{/snippet}
    </Loaded>
  </section>
</div>
