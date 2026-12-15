<script lang="ts">
  import { Eye, Hand } from "@lucide/svelte";
  import { api } from "#lib/api.ts";
  import Counter from "#lib/components/Counter.svelte";
  import { charCount } from "#lib/format.ts";
  import { locale } from "#lib/locale.svelte.ts";
  import { useRefresh } from "#lib/query.svelte.ts";
  import { session } from "#lib/session.svelte.ts";
  import { attempt } from "#lib/toasts.svelte.ts";
  import Btn from "#lib/ui/Btn.svelte";
  import { Busy } from "#lib/ui/busy.svelte.ts";
  import Card from "#lib/ui/Card.svelte";
  import CardHead from "#lib/ui/CardHead.svelte";

  /** The message at the top of the lounge: administrators change it,
   * moderators see it as players do. */
  let { motd }: { motd: string } = $props();

  const { t } = locale;
  const id = $props.id();
  const refresh = useRefresh();
  const saving = new Busy();
  // The draft: the message saved until it is edited, and again once the
  // server sends a new one.
  let text = $derived(motd);

  async function save() {
    if (await saving.run(() => attempt(() => api("/motd", { method: "POST", body: { text } }), t("Welcome message saved.")))) void refresh();
  }

  function onkeydown(e: KeyboardEvent) {
    if (e.key !== "Enter") return;
    e.preventDefault();
    if (text !== motd) void save();
  }
</script>

<Card>
  <CardHead title={t("Welcome message")} sub={t("Shown to everyone who signs in · until the server restarts")} icon={Hand} />
  <div class="card-body stack tight">
    {#if session.isAdmin}
      <div class="field">
        <label class="label" for={id}>
          <span>{t("Message")}</span>
          <Counter n={charCount(text)} max={300} />
        </label>
        <!-- One line, as players see it: Enter saves; a pasted line break is a space. -->
        <textarea {id} class="textarea" rows={3} maxlength={300} value={text} aria-describedby={id + "-h"}
          oninput={(e) => (text = e.currentTarget.value.replace(/\r?\n/g, " "))} {onkeydown}></textarea>
        <div class="hint" id={id + "-h"}>{t("Enter saves.")}</div>
      </div>
    {:else}
      <div class="ops-preview">
        <span class="ops-preview-label"><Eye class="icon" aria-hidden="true" />{t("Players see")}</span>
        <span>{#if motd}{motd}{:else}<span class="faint">{t("No welcome message")}</span>{/if}</span>
      </div>
    {/if}
  </div>
  {#if session.isAdmin}
    <div class="card-foot">
      {#if text !== motd}<Btn label={t("Undo")} kind="ghost" onclick={() => (text = motd)} />{/if}
      <Btn label={t("Save")} kind="primary" busy={saving.busy} disabled={text === motd} onclick={() => void save()} />
    </div>
  {/if}
</Card>
