<script lang="ts">
  // On a phone other than Android (an iPhone): the game is for computers and
  // Android, so offer to send the link (the share sheet, or the clipboard where
  // there's none). On Android the download button already leads to Google Play.
  import { isAndroid } from "../lib/platform";
  import { detectPlatform, platform } from "../lib/platform.svelte";
  import Icon from "./Icon.svelte";

  type Props = { t: { mobileTitle: string; mobileText: string; share: string; copied: string } };
  let { t }: Props = $props();

  let mounted = $state(false);
  let copied = $state(false);
  let timer: ReturnType<typeof setTimeout> | undefined;

  $effect(() => {
    detectPlatform();
    mounted = true;
    return () => clearTimeout(timer);
  });

  async function share() {
    const url = window.location.href.split("#")[0] ?? window.location.href;
    try {
      if (typeof navigator.share === "function") {
        await navigator.share({ title: "Snook Legend", text: t.mobileText, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      copied = true;
      clearTimeout(timer);
      timer = setTimeout(() => (copied = false), 2500);
    } catch {
      // The visitor closed the share sheet, or the clipboard is off limits.
    }
  }
</script>

{#if mounted && platform.os === "mobile" && !isAndroid()}
  <div class="mx-auto mt-6 max-w-md rounded-2xl bg-ink-900/80 p-4 text-left ring-1 ring-white/10">
    <p class="font-semibold text-cream">{t.mobileTitle}</p>
    <p class="mt-1 text-sm leading-relaxed text-mist">{t.mobileText}</p>
    <button type="button" onclick={share} class="btn btn-gold mt-3 h-10 px-5 text-sm">
      <Icon name={copied ? "check" : "share2"} />
      {copied ? t.copied : t.share}
    </button>
  </div>
{/if}
