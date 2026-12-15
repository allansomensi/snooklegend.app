<script lang="ts">
  import { CircleCheck, Info, TriangleAlert, X } from "@lucide/svelte";
  import { locale } from "#lib/locale.svelte.ts";
  import { toasts } from "#lib/toasts.svelte.ts";

  const { t } = locale;
  const icons = { error: TriangleAlert, info: Info, success: CircleCheck };
</script>

<div class="toasts" role="status" aria-live="polite">
  {#each toasts.list as x (x.id)}
    {@const Icon = icons[x.kind]}
    <div class={["toast", x.kind, x.out && "out"]} role={x.kind === "error" ? "alert" : "status"}>
      <Icon class="icon" aria-hidden="true" />
      <div class="toast-text">{x.text}</div>
      <button type="button" class="btn ghost sm icon-only" aria-label={t("Close")} onclick={() => toasts.remove(x.id)}>
        <X class="icon" aria-hidden="true" />
      </button>
    </div>
  {/each}
</div>
