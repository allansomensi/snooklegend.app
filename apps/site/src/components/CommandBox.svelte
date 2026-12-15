<script lang="ts">
  // A terminal command with a copy button.
  import Icon from "./Icon.svelte";

  type Props = {
    command: string;
    prompt?: string;
    copyLabel: string;
    copiedLabel: string;
    class?: string;
  };

  let { command, prompt = "$", copyLabel, copiedLabel, class: extra = "" }: Props = $props();

  let copied = $state(false);
  let code: HTMLElement | undefined = $state();
  let timer: ReturnType<typeof setTimeout> | undefined;

  $effect(() => () => clearTimeout(timer));

  async function copy() {
    try {
      await navigator.clipboard.writeText(command);
    } catch {
      // Old browsers or a page without clipboard permission: select the text instead.
      if (code) {
        const range = document.createRange();
        range.selectNodeContents(code);
        const selection = window.getSelection();
        selection?.removeAllRanges();
        selection?.addRange(range);
      }
      return;
    }
    copied = true;
    clearTimeout(timer);
    timer = setTimeout(() => (copied = false), 2200);
  }
</script>

<div class="group relative flex items-stretch overflow-hidden rounded-2xl bg-black/50 ring-1 ring-white/10 {extra}">
  <div class="scrollbar-none flex min-w-0 flex-1 items-center gap-3 overflow-x-auto px-4 py-3.5 font-mono text-[13px] leading-relaxed">
    <span class="select-none text-felt-400" aria-hidden="true">{prompt}</span>
    <code bind:this={code} class="whitespace-nowrap text-cream/90">{command}</code>
  </div>
  <button
    type="button"
    onclick={copy}
    class="flex shrink-0 items-center gap-2 border-l border-white/10 px-4 text-sm font-semibold transition-colors {copied
      ? 'bg-felt-600/30 text-felt-300'
      : 'bg-white/[0.03] text-cream/80 hover:bg-white/[0.08] hover:text-cream'}"
    aria-label={copied ? copiedLabel : copyLabel}
  >
    <Icon name={copied ? "check" : "copy"} />
    <span class="hidden sm:inline">{copied ? copiedLabel : copyLabel}</span>
  </button>
  <span class="sr-only" aria-live="polite">{copied ? copiedLabel : ""}</span>
</div>
