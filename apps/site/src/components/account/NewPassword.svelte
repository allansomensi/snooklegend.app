<script lang="ts">
  // Choosing the new password, with a link's token.
  import type { Dict } from "../../i18n";
  import { INPUT, LABEL, post, type ErrorCode } from "../../lib/account";
  import { fmt } from "../../lib/text";
  import Notice from "./Notice.svelte";

  type Props = { t: Dict["account"]; token: string; onrestart: () => void };
  let { t, token, onrestart }: Props = $props();

  const id = $props.id();
  let password = $state("");
  let again = $state("");
  let show = $state(false);
  let phase: "idle" | "saving" | "done" = $state("idle");
  let error: ErrorCode | "mismatch" | null = $state(null);
  let name = $state("");
  let first: HTMLInputElement | undefined = $state();

  $effect(() => first?.focus());

  async function submit(e: SubmitEvent) {
    e.preventDefault();
    if (password.length < 8 || /^\d+$/.test(password)) {
      error = "weak_password";
      return;
    }
    if (password !== again) {
      error = "mismatch";
      return;
    }
    error = null;
    phase = "saving";
    const answer = await post("reset", { token, password });
    if (answer.ok) {
      name = String(answer.data["username"] ?? "");
      password = "";
      again = "";
      phase = "done";
    } else {
      error = answer.code;
      phase = "idle";
    }
  }
</script>

{#if phase === "done"}
  <div class="card noise grid gap-5 p-6 ring-1 ring-white/[0.05] sm:p-8">
    <Notice tone="ok">{fmt(t.reset.done, { name })}</Notice>
  </div>
{:else}
  <form onsubmit={submit} novalidate class="card noise grid gap-5 p-6 ring-1 ring-white/[0.05] sm:p-8">
    <div>
      <h2 class="font-display text-2xl font-bold tracking-tight text-cream">{t.reset.newHeading}</h2>
      <p class="mt-2 text-[15px] leading-relaxed text-mist">{t.reset.newSub}</p>
    </div>
    <div>
      <div class="flex items-center justify-between gap-3">
        <label for="{id}-pass" class={LABEL}>{t.reset.password}</label>
        <button type="button" onclick={() => (show = !show)} class="text-[13px] font-semibold text-gold-300 hover:underline">
          {show ? t.reset.hide : t.reset.show}
        </button>
      </div>
      <input
        bind:this={first}
        bind:value={password}
        id="{id}-pass"
        type={show ? "text" : "password"}
        class="{INPUT} mt-1.5"
        autocomplete="new-password"
      />
    </div>
    <div>
      <label for="{id}-again" class={LABEL}>{t.reset.repeat}</label>
      <input bind:value={again} id="{id}-again" type={show ? "text" : "password"} class="{INPUT} mt-1.5" autocomplete="new-password" />
    </div>
    {#if error}
      <Notice tone="error">{error === "mismatch" ? t.reset.mismatch : t.errors[error]}</Notice>
    {/if}
    <button type="submit" disabled={phase === "saving"} class="btn btn-gold h-12 px-6 text-[15px] disabled:opacity-60">
      {phase === "saving" ? t.reset.saving : t.reset.save}
    </button>
    {#if error === "invalid_token"}
      <button type="button" onclick={onrestart} class="justify-self-center text-[14px] font-semibold text-gold-300 hover:underline">
        {t.reset.again}
      </button>
    {/if}
  </form>
{/if}
