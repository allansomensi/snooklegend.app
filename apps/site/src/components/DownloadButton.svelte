<script lang="ts">
  // The one button that downloads (or explains how to install) the right
  // thing for this computer. Until the page knows the computer (on the
  // server, while hydrating, on a phone) it's a link to every way to install;
  // on Android, it's the game's page on Google Play.
  import { detectPlatform, fileFor, openDownload, platform, type DesktopOS } from "../lib/platform.svelte";
  import { isAndroid } from "../lib/platform";
  import { ASSETS, latestAsset, PLAY_STORE_URL, type AssetKey } from "../lib/site";
  import { fmt } from "../lib/text";
  import BrandIcon from "./BrandIcon.svelte";
  import Icon from "./Icon.svelte";

  type Props = {
    t: { downloadFree: string; downloadFor: string; meta: string; os: Record<DesktopOS, string> };
    version: string;
    /** Each file's size, written out. */
    sizes: Record<AssetKey, string>;
    /** Where the button goes until the computer is known: every way to install. */
    fallbackHref: string;
    size?: "lg" | "md" | "sm";
    showMeta?: boolean;
    tone?: "felt" | "cream";
  };

  let { t, version, sizes, fallbackHref, size = "lg", showMeta = false, tone = "felt" }: Props = $props();

  const SIZES = {
    lg: "h-14 px-7 text-[17px] sm:h-[3.75rem] sm:px-8",
    md: "h-12 px-6 text-base",
    sm: "h-9 px-4 text-sm",
  };
  const TONES = {
    felt: "btn-felt",
    cream: "bg-cream text-ink-950 shadow-[0_14px_40px_-10px_rgb(0_0_0/0.6),inset_0_-2px_0_rgb(0_0_0/0.12)] hover:-translate-y-0.5 hover:bg-white",
  };

  // The first render matches the page from the server; the computer is looked at after it.
  let mounted = $state(false);
  let android = $state(false);
  $effect(() => {
    detectPlatform();
    android = isAndroid();
    mounted = true;
  });

  const os: DesktopOS | null = $derived(
    mounted && (platform.os === "windows" || platform.os === "mac" || platform.os === "linux") ? platform.os : null,
  );
  const cls = $derived(`btn ${TONES[tone]} ${SIZES[size]}`);
  const iconCls = $derived(size === "sm" ? "size-4" : "size-5");
  const label = $derived(
    os ? fmt(t.downloadFor, { os: t.os[os] }) : mounted && android ? fmt(t.downloadFor, { os: "Android" }) : t.downloadFree,
  );
  const meta = $derived(
    mounted && android && !os ? "Google Play" : fmt(t.meta, { version, size: os ? sizes[fileFor(os, platform.arch)] : "Windows · macOS · Linux" }),
  );
</script>

<div class="flex flex-col items-center gap-2">
  {#if os === "windows"}
    <a href={latestAsset(ASSETS.winMsi)} class={cls} onclick={() => openDownload({ kind: "file", os: "windows", asset: "winMsi" })}>
      <BrandIcon name="windows" class={iconCls} />
      {label}
    </a>
  {:else if os === "mac" || os === "linux"}
    {@const command = os}
    <button type="button" class={cls} onclick={() => openDownload({ kind: "command", os: command })}>
      <BrandIcon name={command === "mac" ? "apple" : "linux"} class={iconCls} />
      {label}
    </button>
  {:else if mounted && android}
    <a href={PLAY_STORE_URL} class={cls}>
      <BrandIcon name="googlePlay" class={iconCls} />
      {label}
    </a>
  {:else}
    <a href={fallbackHref} class={cls}>
      <Icon name="download" class={iconCls} />
      {label}
    </a>
  {/if}
  {#if showMeta}
    <p class="text-[13px] {tone === 'cream' ? 'text-white/75' : 'text-mist/80'}">{meta}</p>
  {/if}
</div>
