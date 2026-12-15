<script lang="ts">
  // Asking for a link to choose a new password.
  import type { Dict } from "../../i18n";
  import { INPUT, LABEL, post, type ErrorCode } from "../../lib/account";
  import Notice from "./Notice.svelte";

  type Props = {
    t: Dict["account"];
    lang: string;
    /** Where to write without a recovery e-mail: its text and its link (if it can be one). */
    support: { text: string; href: string | null };
  };
  let { t, lang, support }: Props = $props();

  const id = $props.id();
  let login = $state("");
  let phase: "idle" | "sending" | "sent" = $state("idle");
  let error: ErrorCode | null = $state(null);
  let field: HTMLInputElement | undefined = $state();

  $effect(() => field?.focus());

  const parts = $derived(t.reset.noEmail.split("{support}"));

  async function submit(e: SubmitEvent) {
    e.preventDefault();
    const value = login.trim();
    if (!value) {
      error = "bad_request";
      return;
    }
    error = null;
    phase = "sending";
    const answer = await post("forgot", { login: value, lang });
    if (answer.ok) phase = "sent";
    else {
      error = answer.code;
      phase = "idle";
    }
  }
</script>

<form onsubmit={submit} novalidate class="card noise grid gap-5 p-6 ring-1 ring-white/[0.05] sm:p-8">
  {#if phase === "sent"}
    <Notice tone="ok">{t.reset.sent}</Notice>
    <p class="text-[14.5px] leading-relaxed text-mist">
      {parts[0] ?? ""}{#if support.href}<a class="text-gold-300 underline underline-offset-2" href={support.href}>{support.text}</a
        >{:else}{support.text}{/if}{parts[1] ?? ""}
    </p>
  {:else}
    <div>
      <label for={id} class={LABEL}>{t.reset.login}</label>
      <input
        bind:this={field}
        bind:value={login}
        {id}
        class="{INPUT} mt-1.5"
        autocomplete="username"
        autocapitalize="off"
        spellcheck="false"
        maxlength="254"
      />
    </div>
    {#if error}
      <Notice tone="error">{t.errors[error]}</Notice>
    {/if}
    <button type="submit" disabled={phase === "sending"} class="btn btn-gold h-12 px-6 text-[15px] disabled:opacity-60">
      {phase === "sending" ? t.reset.sending : t.reset.send}
    </button>
  {/if}
</form>
