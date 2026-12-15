<script lang="ts">
  import { Pencil, RotateCcw } from "@lucide/svelte";
  import { api, seg } from "#lib/api.ts";
  import { dialogs } from "#lib/dialogs.svelte.ts";
  import { locale } from "#lib/locale.svelte.ts";
  import { sameValue } from "#lib/ops.ts";
  import { useRefresh } from "#lib/query.svelte.ts";
  import { session } from "#lib/session.svelte.ts";
  import { toast } from "#lib/toasts.svelte.ts";
  import type { Setting } from "#lib/types.ts";
  import Badge from "#lib/ui/Badge.svelte";
  import Btn from "#lib/ui/Btn.svelte";
  import { Busy } from "#lib/ui/busy.svelte.ts";
  import TimeAgo from "#lib/ui/TimeAgo.svelte";
  import ItemValue from "./ItemValue.svelte";
  import SettingDialog from "./SettingDialog.svelte";
  import { rangeText, settingWords, showValue, sourceWords } from "./words.ts";

  /** A setting: what it does, its value now, its default, where it comes
   * from, and Change / Reset (administrators). */
  let { s }: { s: Setting } = $props();

  const { t, tf } = locale;
  const refresh = useRefresh();
  const resetting = new Busy();
  const [name, text] = $derived(settingWords(s));
  const [srcLabel, srcTone, srcText] = $derived(sourceWords(s.source));
  const isDefault = $derived(sameValue(s.value, s.default));
  const range = $derived(rangeText(s));
  // A long text (the welcome message) is quoted under its name.
  const long = $derived(s.type === "text" && (s.range?.max_length || 0) > 60);

  const edit = () => dialogs.open(SettingDialog, { s });

  async function reset() {
    const ok = await dialogs.confirm({
      title: tf("Reset “{name}”?", { name }),
      text: tf("Back to {value}, from the server's environment or built in.", { value: showValue(s, s.default) || "—" }),
      confirm: t("Reset"),
      tone: "warning",
      icon: RotateCcw,
    });
    if (!ok) return;
    await resetting.run(async () => {
      try {
        await api("/settings/" + seg(s.key) + "/reset", { method: "POST" });
        toast(tf("“{name}” is back to its default.", { name }));
        void refresh();
      } catch (e) {
        toast(e instanceof Error ? e.message : String(e), "error");
      }
    });
  }
</script>

<div class={["adm-set-row", s.source === "portal" && "mine", !session.isAdmin && "ro"]} id={"setting-" + s.key}>
  <div class="adm-set-about">
    <b class="adm-set-name">{name}</b>
    <p class="adm-set-text">{text}</p>
    {#if long}
      {#if s.value === ""}<span class="adm-set-quote faint">{t("empty")}</span>{:else}<q class="adm-set-quote">{String(s.value)}</q>{/if}
    {/if}
    <div class="adm-set-meta">
      <code>{s.key}</code>
      {#if range}<span>{range}</span>{/if}
      {#if !isDefault}<span class="adm-set-default">{tf("default {value}", { value: showValue(s, s.default) || "—" })}</span>{/if}
      {#if s.source === "portal" && s.updated_by}
        <span>{tf("by {name}", { name: s.updated_by })} · <TimeAgo at={s.updated_at} /></span>
      {/if}
    </div>
  </div>
  <div class="adm-set-value">
    {#if s.type === "bool"}
      <Badge kind={s.value ? "success dot" : "dot"}>{showValue(s, s.value)}</Badge>
    {:else if s.type === "item"}
      {#if s.value}<ItemValue code={String(s.value)} />{:else}<span class="adm-set-v faint">{t("The catalogue's")}</span>{/if}
    {:else if s.type === "text"}
      {#if !long}
        {#if s.value === ""}<span class="adm-set-v faint">{t("empty")}</span>{:else}<span class="adm-set-v">{String(s.value)}</span>{/if}
      {/if}
    {:else}
      <span class="adm-set-v num">{showValue(s, s.value)}</span>
    {/if}
    {#if s.source !== "default"}<Badge kind={srcTone} title={srcText || undefined}>{srcLabel}</Badge>{/if}
  </div>
  {#if session.isAdmin}
    <div class="adm-set-actions">
      <Btn label={t("Edit")} kind="sm" icon={Pencil} onclick={edit} aria-label={tf("Edit “{name}”", { name })} />
      {#if s.source === "portal"}
        <Btn label={tf("Reset “{name}”", { name })} kind="sm ghost" icon={RotateCcw} iconOnly busy={resetting.busy} onclick={() => void reset()} />
      {/if}
    </div>
  {/if}
</div>
