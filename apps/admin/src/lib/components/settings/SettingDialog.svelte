<script lang="ts">
  import { Info, SlidersHorizontal } from "@lucide/svelte";
  import { api, seg } from "#lib/api.ts";
  import Counter from "#lib/components/Counter.svelte";
  import { charCount } from "#lib/format.ts";
  import { locale } from "#lib/locale.svelte.ts";
  import { checkSetting, sameValue } from "#lib/ops.ts";
  import { useRefresh } from "#lib/query.svelte.ts";
  import { toast } from "#lib/toasts.svelte.ts";
  import type { Setting } from "#lib/types.ts";
  import Badge from "#lib/ui/Badge.svelte";
  import Btn from "#lib/ui/Btn.svelte";
  import { Busy } from "#lib/ui/busy.svelte.ts";
  import Modal from "#lib/ui/Modal.svelte";
  import Segmented from "#lib/ui/Segmented.svelte";
  import ItemSetting from "./ItemSetting.svelte";
  import { choiceWord, meaning, rangeText, settingWords, showValue, sourceWords, WEEKDAYS, weekday } from "./words.ts";

  /** Changing a setting, in a window: the control for its kind, what the
   * value means, its range; Save sends it (it applies at once). */
  let { s, onClose }: { s: Setting; onClose: () => void } = $props();

  const { t, tf, fmtNum } = locale;
  const id = $props.id();
  const uid = id + "-value";
  const formId = id + "-form";
  const refresh = useRefresh();
  const saving = new Busy();
  const [name, text] = $derived(settingWords(s));
  const [srcLabel, srcTone] = $derived(sourceWords(s.source));
  const r = $derived(s.range || {});
  const range = $derived(rangeText(s));
  // The setting is given once, when the window opens.
  // svelte-ignore state_referenced_locally
  let draft = $state<string | boolean>(s.type === "bool" ? !!s.value : String(s.value ?? ""));
  let error = $state<string | null>(null);
  const checked = $derived(checkSetting(s, draft));
  const invalid = $derived("error" in checked);
  const dirty = $derived("value" in checked ? !sameValue(checked.value, s.value) : true);
  const means = $derived("value" in checked ? meaning(s, checked.value) : null);
  const labelled = $derived(s.type !== "choice" && s.type !== "item");
  const long = $derived((r.max_length || 0) > 60);

  /** What is wrong with the value, in words. */
  function problem(e: string): string {
    if (e === "range") return tf("From {min} to {max}.", { min: fmtNum(r.min ?? 0), max: fmtNum(r.max ?? 0) });
    if (e === "number") return t("A whole number.");
    if (e === "time") return t("A time is needed (HH:MM).");
    if (e === "length") return tf("{n} characters at most.", { n: fmtNum(r.max_length ?? 0) });
    return t("Choose one of the options.");
  }

  function save(e?: SubmitEvent) {
    e?.preventDefault();
    if (!dirty) return;
    void saving.run(async () => {
      error = null;
      if (!("value" in checked)) {
        error = problem(checked.error);
        return;
      }
      try {
        await api("/settings/" + seg(s.key), { method: "POST", body: { value: checked.value } });
        toast(tf("“{name}” saved.", { name }));
        void refresh();
        onClose();
      } catch (err) {
        error = err instanceof Error ? err.message : String(err);
      }
    });
  }

  const setDraft = (v: string | boolean) => (draft = v);
</script>

<Modal title={name} {text} icon={SlidersHorizontal} {onClose}>
  <form id={formId} class="adm-set-form" novalidate onsubmit={save}>
    <dl class="adm-set-now">
      <div>
        <dt>{t("Current value")}</dt>
        <dd>{showValue(s, s.value) || "—"} <Badge kind={srcTone}>{srcLabel}</Badge></dd>
      </div>
      <div>
        <dt>{t("Default value")}</dt>
        <dd>{showValue(s, s.default) || "—"}</dd>
      </div>
    </dl>
    <div class="field">
      {#if labelled}<label class="label" for={uid}>{t("New value")}</label>{:else}<span class="label">{t("New value")}</span>{/if}
      {#if s.type === "bool"}
        <label class="switch adm-set-switch">
          <input id={uid} type="checkbox" role="switch" checked={!!draft} onchange={(e) => setDraft(e.currentTarget.checked)} />
          <span>{draft ? t("On") : t("Off")}</span>
        </label>
      {:else if s.type === "choice"}
        <Segmented {name} value={String(draft)} onChange={setDraft} options={(r.options || []).map((o): [string, string] => [o, choiceWord(o)])} />
      {:else if s.key === "cup_weekday"}
        <select id={uid} class="select" value={String(draft)} onchange={(e) => setDraft(e.currentTarget.value)}>
          {#each WEEKDAYS as d (d)}<option value={String(d)}>{weekday(d)}</option>{/each}
        </select>
      {:else if s.type === "time"}
        <input id={uid} class="input adm-set-input" type="time" value={String(draft)} oninput={(e) => setDraft(e.currentTarget.value)} />
      {:else if s.type === "item"}
        <ItemSetting value={String(draft)} onChange={setDraft} label={name} />
      {:else if s.type === "text"}
        {#if long}
          <textarea id={uid} class={["textarea", invalid && "invalid"]} rows={3} value={String(draft)} oninput={(e) => setDraft(e.currentTarget.value)}
            onkeydown={(e) => {
              if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) save();
            }}></textarea>
        {:else}
          <input id={uid} class={["input", invalid && "invalid"]} value={String(draft)} oninput={(e) => setDraft(e.currentTarget.value)} />
        {/if}
        {#if r.max_length}<Counter n={charCount(String(draft))} max={r.max_length} class="adm-set-counter" />{/if}
      {:else}
        <input id={uid} class={["input num adm-set-input", invalid && "invalid"]} type="number" inputmode="numeric" min={r.min} max={r.max} step={1}
          value={String(draft)} oninput={(e) => setDraft(e.currentTarget.value)} />
      {/if}
      {#if means}<span class="hint adm-set-means">= {means}</span>{/if}
      {#if range && s.type !== "text"}<span class="hint">{range}</span>{/if}
      {#if "error" in checked && dirty}<span class="error-text">{problem(checked.error)}</span>{/if}
      {#if error}<span class="error-text" role="alert">{error}</span>{/if}
    </div>
    {#if s.source === "env"}
      <p class="adm-set-note">
        <Info class="icon" aria-hidden="true" />
        {t("This value comes from an environment variable of the server. A value saved here wins over it until it is reset.")}
      </p>
    {/if}
    <p class="adm-set-note">
      <Info class="icon" aria-hidden="true" />
      {t("It applies at once, without a restart, and goes in the audit log.")}
    </p>
  </form>
  {#snippet footer()}
    <Btn label={t("Cancel")} onclick={onClose} />
    <button type="submit" form={formId} class="btn primary" disabled={!dirty || saving.busy} data-primary>
      {t("Save")}
    </button>
  {/snippet}
</Modal>
