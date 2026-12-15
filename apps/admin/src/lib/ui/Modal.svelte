<script lang="ts" module>
  export type Tone = "" | "danger" | "warning" | "info" | "success";
</script>

<script lang="ts">
  import { X, type LucideIcon } from "@lucide/svelte";
  import { Dialog } from "bits-ui";
  import type { Snippet } from "svelte";
  import { locale } from "#lib/locale.svelte.ts";

  /** A window over the page: Esc, a click outside or × closes it, the
   * keyboard stays inside, and goes back where it was afterwards. */
  let { title, text, icon: Icon, tone = "", wide = false, onClose, footer, children, initialFocus, onkeydown }: {
    title: string;
    text?: string | Snippet | undefined;
    icon?: LucideIcon | undefined;
    tone?: Tone;
    wide?: boolean;
    onClose: () => void;
    footer?: Snippet | undefined;
    children?: Snippet | undefined;
    /** What gets the keyboard when the window opens (else the first field,
     * else the primary button). */
    initialFocus?: (() => HTMLElement | null | undefined) | undefined;
    onkeydown?: ((e: KeyboardEvent) => void) | undefined;
  } = $props();

  const { t } = locale;
  let content: HTMLElement | null = $state(null);

  function focusFirst(e: Event) {
    e.preventDefault();
    const root = content;
    // On a touch screen a field focused at once would bring up the keyboard
    // over the window: the window itself takes the focus.
    const touch = matchMedia("(pointer: coarse)").matches;
    const first =
      initialFocus?.() ||
      (touch ? root : root?.querySelector<HTMLElement>("input:not([type=checkbox]), textarea, select")) ||
      root?.querySelector<HTMLElement>("[data-primary]") ||
      root?.querySelector<HTMLElement>("button");
    setTimeout(() => first?.focus({ preventScroll: true }), 0);
  }
</script>

<Dialog.Root open onOpenChange={(open) => !open && onClose()}>
  <Dialog.Portal>
    <Dialog.Overlay class="dialog-scrim">
      <Dialog.Content bind:ref={content} class={["dialog", wide && "wide"]} onOpenAutoFocus={focusFirst} {onkeydown}>
        <div class="dialog-head">
          {#if Icon}<div class={["dialog-icon", tone]}><Icon class="icon" aria-hidden="true" /></div>{/if}
          <div class="grow">
            <Dialog.Title>
              {#snippet child({ props })}<h2 {...props}>{title}</h2>{/snippet}
            </Dialog.Title>
            {#if text}
              <Dialog.Description>
                {#snippet child({ props })}<p {...props}>{#if typeof text === "string"}{text}{:else}{@render text()}{/if}</p>{/snippet}
              </Dialog.Description>
            {/if}
          </div>
          <Dialog.Close class="btn ghost sm icon-only" aria-label={t("Close")}><X class="icon" aria-hidden="true" /></Dialog.Close>
        </div>
        <div class="dialog-body">{@render children?.()}</div>
        {#if footer}<div class="dialog-foot">{@render footer()}</div>{/if}
      </Dialog.Content>
    </Dialog.Overlay>
  </Dialog.Portal>
</Dialog.Root>
