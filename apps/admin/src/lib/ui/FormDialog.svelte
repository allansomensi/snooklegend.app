<script lang="ts" module>
  import type { LucideIcon } from "@lucide/svelte";
  import type { Snippet } from "svelte";
  import type { Preview } from "#lib/types.ts";
  import type { Tone } from "./Modal.svelte";

  export type FieldValue = string | boolean;
  export type Values = Record<string, FieldValue>;

  interface Base {
    name: string;
    label?: string;
    hint?: string;
    required?: boolean;
    optional?: boolean;
    /** The most characters (shows a counter). */
    max?: number;
    /** A problem with the value, or null. */
    validate?: (v: string, all: Values) => string | null;
  }

  export type Field =
    | (Base & { type?: "text" | "password" | "number"; placeholder?: string; autocomplete?: AutoFill; value?: string; min?: number; maxValue?: number; step?: number })
    | (Base & { type: "textarea"; rows?: number; placeholder?: string; value?: string })
    | (Base & { type: "select"; options: [string, string][]; value?: string })
    | (Base & { type: "choices"; options: [string, string][]; value?: string })
    | (Base & { type: "checkbox"; value?: boolean })
    /** Chips that fill the field `target` with their text. */
    | { type: "chips"; name: string; target: string; options: string[] }
    /** Anything else between the fields, drawn from the values. */
    | { type: "node"; name: string; node: Snippet<[Values]> }
    /** A control of the page's own (an item picker, a date…): it gets the
     * value, a way to change it, and the other values. */
    | (Base & { type: "custom"; value?: FieldValue; render: Snippet<[FieldValue, (v: FieldValue) => void, Values]> });

  export interface FormDialogProps {
    title: string;
    text?: string;
    icon?: LucideIcon;
    tone?: Tone;
    wide?: boolean;
    fields: Field[];
    /** Shown under the fields, from the values (a preview). */
    extra?: Snippet<[Values]>;
    submit?: string;
    submitKind?: "primary" | "danger";
    /** The notification the player would get with these values (the API's
     * `"preview": true`; null: nobody is told). When given, the first press
     * shows it and the next one sends; changing a value asks for it again. */
    preview?: (values: Values) => Promise<Preview | null>;
    /** The players told, in the order of the preview's `players` (the two
     * of a game, the four of a doubles game). */
    previewNames?: string[];
    /** Gets the values; throws to show an error (the window stays open). */
    onSubmit: (values: Values) => Promise<void>;
    onClose: () => void;
  }

  function initialValue(f: Field): FieldValue {
    if (f.type === "chips" || f.type === "node") return "";
    if (f.type === "custom") return f.value ?? "";
    if (f.type === "checkbox") return !!f.value;
    if (f.type === "choices" || f.type === "select") return f.value ?? f.options[0]?.[0] ?? "";
    return f.value ?? "";
  }
</script>

<script lang="ts">
  import { Eye, TriangleAlert } from "@lucide/svelte";
  import NotificationPreview from "#lib/components/NotificationPreview.svelte";
  import { charCount } from "#lib/format.ts";
  import { locale } from "#lib/locale.svelte.ts";
  import Modal from "./Modal.svelte";
  import Spinner from "./Spinner.svelte";

  /** A form in a window. Enter sends it (Ctrl+Enter in a text area). */
  let { title, text, icon, tone, wide = false, fields, extra, submit, submitKind = "primary", preview, previewNames, onSubmit, onClose }: FormDialogProps = $props();

  const { t, tf, fmtNum } = locale;
  const uid = $props.id();
  // The fields are given once, when the window opens.
  // svelte-ignore state_referenced_locally
  let values = $state<Values>(Object.fromEntries(fields.map((f) => [f.name, initialValue(f)])));
  let error = $state<string | null>(null);
  let invalid = $state<string | null>(null);
  let sending = $state(false);
  const inputs: Record<string, HTMLElement | null> = {};
  // The preview shown, and the values it was made from.
  let shown = $state<{ key: string; data: Preview | null } | null>(null);
  const key = $derived(JSON.stringify(values));
  const previewed = $derived(!!shown && shown.key === key);
  const fieldId = (name: string) => `${uid}-${name}`;
  const set = (name: string, v: FieldValue) => (values[name] = v);

  function problemOf(f: Field): string | null {
    if (f.type === "chips" || f.type === "node" || f.type === "checkbox") return null;
    const label = f.label || f.name;
    const v = values[f.name];
    if (f.type === "custom") {
      if (f.required && (v === "" || v === undefined)) return tf("Fill in “{field}”.", { field: label });
      return f.validate ? f.validate(String(v ?? ""), values) : null;
    }
    const s = String(v ?? "");
    if (f.required && !s.trim()) return tf("Fill in “{field}”.", { field: label });
    if (f.max && charCount(s) > f.max) return tf("“{field}” is too long.", { field: label });
    return f.validate ? f.validate(s, values) : null;
  }

  async function run() {
    if (sending) return;
    error = null;
    for (const f of fields) {
      const problem = problemOf(f);
      if (problem) {
        invalid = f.name;
        error = problem;
        inputs[f.name]?.focus();
        return;
      }
    }
    invalid = null;
    sending = true;
    if (preview && !previewed) {
      try {
        shown = { key, data: await preview($state.snapshot(values)) };
      } catch (e) {
        error = e instanceof Error ? e.message : String(e);
      }
      sending = false;
      return;
    }
    try {
      await onSubmit($state.snapshot(values));
      onClose();
    } catch (e) {
      error = e instanceof Error ? e.message : String(e);
      sending = false;
    }
  }

  function onkeydown(e: KeyboardEvent) {
    const el = e.target as HTMLElement;
    const tag = el.tagName;
    if (e.key === "Enter" && ((tag === "INPUT" && (el as HTMLInputElement).type !== "checkbox") || (tag === "TEXTAREA" && (e.ctrlKey || e.metaKey)))) {
      e.preventDefault();
      void run();
    }
  }

  /** Keeps a field's element, to put the keyboard on it when it's wrong. */
  function field(name: string) {
    return (el: HTMLElement) => {
      inputs[name] = el;
      return () => {
        if (inputs[name] === el) inputs[name] = null;
      };
    };
  }
</script>

{#snippet labelText(f: { label?: string; optional?: boolean })}
  <span>{f.label}{#if f.optional}<span class="faint">&nbsp;· {t("optional")}</span>{/if}</span>
{/snippet}

<Modal {title} {text} {icon} {tone} {wide} {onClose} {onkeydown}>
  {#each fields as f (f.name)}
    {#if f.type === "node"}
      {@render f.node(values)}
    {:else if f.type === "chips"}
      <div class="chips">
        {#each f.options as label (label)}
          <button type="button" class="chip" onclick={() => { set(f.target, label); inputs[f.target]?.focus(); }}>{label}</button>
        {/each}
      </div>
    {:else if f.type === "custom"}
      <div class={["field", invalid === f.name && "invalid"]}>
        {#if f.label}<div class="label">{@render labelText(f)}</div>{/if}
        {@render f.render(values[f.name] ?? "", (x) => set(f.name, x), values)}
        {#if f.hint}<div class="hint">{f.hint}</div>{/if}
      </div>
    {:else if f.type === "checkbox"}
      <label class="check" for={fieldId(f.name)}>
        <input id={fieldId(f.name)} type="checkbox" checked={!!values[f.name]} onchange={(e) => set(f.name, e.currentTarget.checked)} />
        {f.label}
      </label>
    {:else}
      {@const v = String(values[f.name] ?? "")}
      {@const n = f.max ? charCount(v) : 0}
      <div class="field">
        {#if f.label}
          <label class="label" for={f.type === "choices" ? undefined : fieldId(f.name)}>
            {@render labelText(f)}
            {#if f.max}<span class={["counter", n > f.max && "over"]}>{fmtNum(n)} / {fmtNum(f.max)}</span>{/if}
          </label>
        {/if}
        {#if f.type === "textarea"}
          <textarea {@attach field(f.name)} id={fieldId(f.name)} class={["textarea", invalid === f.name && "invalid"]} rows={f.rows || 3}
            placeholder={f.placeholder || ""} maxlength={f.max ? f.max * 2 : undefined} value={v} oninput={(e) => set(f.name, e.currentTarget.value)}></textarea>
        {:else if f.type === "select"}
          <select {@attach field(f.name)} id={fieldId(f.name)} class="select" value={v} onchange={(e) => set(f.name, e.currentTarget.value)}>
            {#each f.options as [val, label] (val)}<option value={val}>{label}</option>{/each}
          </select>
        {:else if f.type === "choices"}
          <div class="chips" role="radiogroup" aria-label={f.label}>
            {#each f.options as [val, label] (val)}
              <button type="button" role="radio" aria-checked={v === val} class={["chip", v === val && "on"]} onclick={() => set(f.name, val)}>{label}</button>
            {/each}
          </div>
        {:else}
          <input {@attach field(f.name)} id={fieldId(f.name)} class={["input", invalid === f.name && "invalid"]} type={f.type || "text"} placeholder={f.placeholder || ""}
            autocomplete={f.autocomplete || "off"} min={f.min} max={f.type === "number" ? f.maxValue : undefined} step={f.step}
            value={v} oninput={(e) => set(f.name, e.currentTarget.value)} />
        {/if}
        {#if f.hint}<div class="hint">{f.hint}</div>{/if}
      </div>
    {/if}
  {/each}
  {@render extra?.(values)}
  {#if preview && shown}
    {#if shown.data}
      <div class={{ stale: !previewed }}>
        <NotificationPreview preview={shown.data} names={previewNames} />
        {#if !previewed}<div class="hint">{t("You changed something: preview it again before sending.")}</div>{/if}
      </div>
    {:else if previewed}
      <div class="hint">{t("The player isn't told about this.")}</div>
    {/if}
  {/if}
  {#if error}
    <div class="alert danger" role="alert">
      <TriangleAlert class="icon" aria-hidden="true" />
      <div>{error}</div>
    </div>
  {/if}
  {#snippet footer()}
    <button type="button" class="btn" onclick={onClose}>{t("Cancel")}</button>
    <button type="button" data-primary class={["btn", submitKind]} disabled={sending} onclick={() => void run()}>
      {#if sending}<Spinner />{:else if preview && !previewed}<Eye class="icon" aria-hidden="true" />{/if}
      {preview && !previewed ? t("Preview") : submit || t("Save")}
    </button>
  {/snippet}
</Modal>
