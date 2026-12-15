<script lang="ts">
  // Confirms the recovery e-mail with the link's token (after `#`), as the page opens.
  import type { Dict } from "../../i18n";
  import { confirmEmail, watchToken, type ErrorCode } from "../../lib/account";
  import { fmt } from "../../lib/text";
  import Notice from "./Notice.svelte";

  let { t }: { t: Dict["account"] } = $props();

  let token: string | null | undefined = $state(undefined);
  let answer: { kind: "done"; email: string; name: string } | { kind: "error"; code: ErrorCode } | null = $state(null);

  $effect(() => watchToken((next) => (token = next)));

  $effect(() => {
    if (!token) return;
    let live = true;
    void confirmEmail(token).then((r) => {
      if (!live) return;
      answer = r.ok
        ? { kind: "done", email: String(r.data["email"] ?? ""), name: String(r.data["username"] ?? "") }
        : { kind: "error", code: r.code };
    });
    return () => {
      live = false;
    };
  });
</script>

<div class="card noise grid gap-5 p-6 ring-1 ring-white/[0.05] sm:p-8" aria-live="polite">
  {#if answer?.kind === "done"}
    <Notice tone="ok">{fmt(t.confirm.done, { email: answer.email, name: answer.name })}</Notice>
  {:else if answer?.kind === "error"}
    <Notice tone="error">{t.errors[answer.code]}</Notice>
  {:else if token === null}
    <p class="text-[15px] text-mist">{t.confirm.noToken}</p>
  {:else}
    <p class="text-[15px] text-mist">{t.confirm.checking}</p>
  {/if}
</div>
