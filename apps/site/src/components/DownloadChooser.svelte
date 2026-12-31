<script lang="ts">
  // Every way to install the game, by system (the visitor's own first), with
  // the version, its links and the checksums to verify a download.
  import type { Dict } from "../i18n";
  import { detectPlatform, openDownload, platform, type DesktopOS } from "../lib/platform.svelte";
  import type { ReleaseView } from "../lib/release";
  import {
    ASSETS,
    CHANGELOG_URL,
    GITHUB_URL,
    INSTALL_PS1,
    INSTALL_SH,
    ITCH_URL,
    latestAsset,
    MS_STORE_URL,
    RELEASES_URL,
    type AssetKey,
  } from "../lib/site";
  import { fmt } from "../lib/text";
  import BrandIcon from "./BrandIcon.svelte";
  import CommandBox from "./CommandBox.svelte";
  import Icon from "./Icon.svelte";
  import Rich from "./Rich.svelte";
  import type { BrandName } from "../lib/brand-icons";
  import type { IconName } from "../lib/icons";
  import type { Snippet } from "svelte";

  type Props = { t: Pick<Dict, "download" | "os">; release: ReleaseView };
  let { t, release }: Props = $props();

  const d = $derived(t.download);

  const TABS: readonly { os: DesktopOS; icon: BrandName }[] = [
    { os: "windows", icon: "windows" },
    { os: "mac", icon: "apple" },
    { os: "linux", icon: "linux" },
  ];

  const FILES: Record<DesktopOS, readonly [AssetKey, AssetKey]> = {
    windows: ["winMsi", "winZip"],
    mac: ["macArm", "macIntel"],
    linux: ["linuxX64", "linuxArm"],
  };

  const VERIFY: Record<DesktopOS, (file: string) => { prompt: string; cmd: string }> = {
    windows: (f) => ({ prompt: "PS>", cmd: `Get-FileHash .\\${f} -Algorithm SHA256` }),
    mac: (f) => ({ prompt: "$", cmd: `shasum -a 256 ${f}` }),
    linux: (f) => ({ prompt: "$", cmd: `sha256sum ${f}` }),
  };

  let mounted = $state(false);
  $effect(() => {
    detectPlatform();
    mounted = true;
  });

  const detected: DesktopOS | null = $derived(
    mounted && (platform.os === "windows" || platform.os === "mac" || platform.os === "linux") ? platform.os : null,
  );
  let chosen: DesktopOS | null = $state(null);
  const tab: DesktopOS = $derived(chosen ?? detected ?? "windows");
  const verify = $derived(VERIFY[tab](ASSETS[FILES[tab][0]]));
  const archFiles = $derived(
    tab === "mac"
      ? ([
          ["macArm", d.mac.arm, platform.arch !== "x64"],
          ["macIntel", d.mac.intel, platform.arch === "x64"],
        ] as const)
      : ([
          ["linuxX64", d.linux.x64, platform.arch !== "arm64"],
          ["linuxArm", d.linux.arm, platform.arch === "arm64"],
        ] as const),
  );

  function onTabKey(e: KeyboardEvent, os: DesktopOS) {
    const i = TABS.findIndex((x) => x.os === os);
    const step = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!step) return;
    const next = TABS[(i + step + TABS.length) % TABS.length];
    if (!next) return;
    chosen = next.os;
    document.getElementById(`tab-${next.os}`)?.focus();
  }
</script>

{#snippet option(o: {
  icon: { kind: "icon"; name: IconName } | { kind: "brand"; name: BrandName };
  title: string;
  text: string;
  body: Snippet;
  recommended?: string;
  detected?: string;
  note?: string;
  wide?: boolean;
  extra?: string;
})}
  {@const big = Boolean(o.recommended)}
  <div
    class="card noise flex flex-col overflow-hidden p-6 sm:p-7 {big ? 'shadow-[0_30px_80px_-40px_rgb(36_163_91/0.6)] ring-1 ring-felt-400/30' : ''} {o.extra ??
      ''}"
  >
    {#if big}
      <div class="pointer-events-none absolute inset-0 bg-[radial-gradient(70%_120%_at_0%_0%,rgb(36_163_91/0.16),transparent_60%)]"></div>
    {/if}
    <div class="relative flex flex-1 flex-col gap-5 {big && !o.wide ? 'md:flex-row md:items-center md:justify-between' : ''}">
      <div class="flex items-start gap-4">
        <span
          class="grid size-11 shrink-0 place-items-center rounded-xl ring-1 {big
            ? 'bg-felt-500/20 text-felt-300 ring-felt-400/30'
            : 'bg-white/[0.05] text-cream/80 ring-white/10'}"
        >
          {#if o.icon.kind === "brand"}
            <BrandIcon name={o.icon.name} class="size-5" />
          {:else}
            <Icon name={o.icon.name} class="size-5" />
          {/if}
        </span>
        <div>
          <div class="flex flex-wrap items-center gap-2">
            <h3 class="font-display text-lg font-bold tracking-tight text-cream sm:text-xl">{o.title}</h3>
            {#if o.recommended}
              <span
                class="rounded-full bg-felt-500/20 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-felt-300 ring-1 ring-felt-400/30"
              >
                {o.recommended}
              </span>
            {/if}
            {#if o.detected}
              <span class="rounded-full bg-gold-400/10 px-2.5 py-0.5 text-[11px] font-semibold text-gold-300 ring-1 ring-gold-400/25">
                {o.detected}
              </span>
            {/if}
          </div>
          <p class="mt-1.5 max-w-2xl text-sm leading-relaxed text-mist">{o.text}</p>
        </div>
      </div>
      <div class={big && !o.wide ? "shrink-0" : "mt-auto"}>{@render o.body()}</div>
      {#if o.note}
        <p class="text-xs leading-relaxed text-fog">{o.note}</p>
      {/if}
    </div>
  </div>
{/snippet}

{#snippet extLink(href: string, label: string, github: boolean)}
  <a
    {href}
    target="_blank"
    rel="noopener"
    class="inline-flex items-center gap-1.5 whitespace-nowrap py-1 font-medium text-cream/75 transition hover:text-gold-200"
  >
    {#if github}<BrandIcon name="github" />{/if}
    {label}
    <Icon name="arrowUpRight" class="size-3.5" />
  </a>
{/snippet}

<!-- The systems -->
<div class="mt-12 flex justify-center">
  <div role="tablist" aria-label={d.kicker} class="inline-flex rounded-full bg-white/[0.05] p-1.5 ring-1 ring-white/10">
    {#each TABS as item (item.os)}
      {@const active = tab === item.os}
      <button
        type="button"
        role="tab"
        id="tab-{item.os}"
        aria-selected={active}
        aria-controls="panel-{item.os}"
        tabindex={active ? 0 : -1}
        onclick={() => (chosen = item.os)}
        onkeydown={(e) => onTabKey(e, item.os)}
        class="relative flex items-center gap-2 rounded-full px-3 py-2.5 text-sm font-semibold transition min-[380px]:px-4 sm:px-6 sm:text-[15px] {active
          ? 'bg-cream text-ink-950 shadow-lg'
          : 'text-cream/70 hover:text-cream'}"
      >
        <BrandIcon name={item.icon} />
        {t.os[item.os]}
        {#if detected === item.os}
          <span class="size-1.5 rounded-full {active ? 'bg-felt-600' : 'bg-felt-400'}" title={d.detected}></span>
        {/if}
      </button>
    {/each}
  </div>
</div>

<div id="panel-{tab}" role="tabpanel" aria-labelledby="tab-{tab}" class="mx-auto mt-10 max-w-5xl">
  {#if tab === "windows"}
    {#snippet msi()}
      <a
        href={latestAsset(ASSETS.winMsi)}
        onclick={() => openDownload({ kind: "file", os: "windows", asset: "winMsi" })}
        class="btn btn-felt h-13 px-7 text-base"
      >
        <Icon name="download" class="size-5" />
        {d.windows.msiButton}
        <span class="text-sm font-medium text-white/75">{release.sizes.winMsi}</span>
      </a>
    {/snippet}
    {#snippet store()}
      <a href={MS_STORE_URL} target="_blank" rel="noopener" class="btn btn-ghost h-11 w-full px-5 text-sm">
        {d.windows.storeButton}
        <Icon name="arrowUpRight" class="size-4" />
      </a>
    {/snippet}
    {#snippet zip()}
      <a
        href={latestAsset(ASSETS.winZip)}
        onclick={() => openDownload({ kind: "file", os: "windows", asset: "winZip" })}
        class="btn btn-ghost h-11 w-full px-5 text-sm"
      >
        <Icon name="download" class="size-4" />
        {d.windows.zipButton}
        <span class="text-xs font-normal text-mist">{release.sizes.winZip}</span>
      </a>
    {/snippet}
    {#snippet powershell()}
      <CommandBox command={INSTALL_PS1} prompt="PS>" copyLabel={d.copy} copiedLabel={d.copied} />
    {/snippet}
    <div class="grid gap-4 md:grid-cols-3">
      {@render option({
        icon: { kind: "icon", name: "package" },
        title: d.windows.msiTitle,
        text: d.windows.msiText,
        body: msi,
        recommended: d.recommended,
        ...(detected === "windows" ? { detected: d.detected } : {}),
        extra: "md:col-span-3",
      })}
      {@render option({ icon: { kind: "brand", name: "microsoft" }, title: d.windows.storeTitle, text: d.windows.storeText, body: store })}
      {@render option({ icon: { kind: "icon", name: "fileArchive" }, title: d.windows.zipTitle, text: d.windows.zipText, body: zip })}
      {@render option({ icon: { kind: "icon", name: "terminal" }, title: d.windows.psTitle, text: d.windows.psText, body: powershell })}
    </div>
  {:else}
    {@const sys = tab === "mac" ? d.mac : d.linux}
    {@const os = tab}
    {#snippet command()}
      <CommandBox command={INSTALL_SH} copyLabel={d.copy} copiedLabel={d.copied} class="w-full" />
      <ol class="mt-5 grid gap-3 sm:grid-cols-3">
        {#each sys.steps as step, i (i)}
          <li class="flex gap-3 rounded-2xl bg-black/20 p-4 text-sm leading-relaxed text-cream/85 ring-1 ring-white/[0.06]">
            <span
              class="grid size-6 shrink-0 place-items-center rounded-full bg-gold-400/15 font-display text-xs font-bold text-gold-300 ring-1 ring-gold-400/30"
            >
              {i + 1}
            </span>
            <span><Rich text={step} /></span>
          </li>
        {/each}
      </ol>
    {/snippet}
    {#snippet files()}
      <div class="grid gap-2 sm:grid-cols-2">
        {#each archFiles as [key, label, likely] (key)}
          <a
            href={latestAsset(ASSETS[key])}
            onclick={() => openDownload({ kind: "file", os, asset: key })}
            class="btn btn-ghost h-12 justify-between rounded-2xl px-5 text-sm {likely && detected === os ? 'ring-1 ring-felt-400/50' : ''}"
          >
            <span class="flex items-center gap-2.5">
              <Icon name="download" class="size-4" />
              {label}
            </span>
            <span class="text-xs font-normal text-mist">{release.sizes[key]}</span>
          </a>
        {/each}
      </div>
    {/snippet}
    <div class="grid gap-4">
      {@render option({
        icon: { kind: "icon", name: "terminal" },
        title: sys.cmdTitle,
        text: sys.cmdText,
        body: command,
        recommended: d.recommended,
        ...(detected === os ? { detected: d.detected } : {}),
        wide: true,
      })}
      {@render option({
        icon: { kind: "icon", name: "fileArchive" },
        title: sys.fileTitle,
        text: sys.fileText,
        body: files,
        wide: true,
        note: tab === "mac" ? d.mac.whichMac : d.linux.deps,
      })}
    </div>
  {/if}

  <!-- The version, its links and the checksums -->
  <div class="mt-6 flex flex-col gap-4 rounded-3xl bg-white/[0.025] p-5 ring-1 ring-white/[0.07] sm:p-6">
    <div class="flex flex-wrap items-center gap-x-6 gap-y-3 text-sm">
      <span class="inline-flex items-center gap-2 font-semibold text-cream">
        <span class="size-2 rounded-full bg-felt-400 shadow-[0_0_10px_2px_rgb(63_192_118/0.6)]"></span>
        {fmt(d.version, { version: release.version })}
      </span>
      <span class="text-mist">{fmt(d.released, { date: release.released })}</span>
      <span class="flex w-full flex-wrap gap-x-5 gap-y-2 sm:w-auto sm:flex-1 sm:justify-end">
        {@render extLink(CHANGELOG_URL, d.whatsNew, false)}
        {@render extLink(RELEASES_URL, d.allReleases, false)}
        {@render extLink(ITCH_URL, d.itch, false)}
        {@render extLink(GITHUB_URL, d.source, true)}
      </span>
    </div>

    <details class="group rounded-2xl bg-black/20 ring-1 ring-white/[0.06]">
      <summary class="flex cursor-pointer items-center gap-3 px-4 py-3.5 text-sm font-semibold text-cream/85 transition hover:text-cream">
        <Icon name="shieldCheck" class="size-4 text-felt-400" />
        {d.checksums}
        <Icon name="chevronDown" class="ml-auto size-4 text-mist transition-transform group-open:rotate-180" />
      </summary>
      <div class="space-y-4 border-t border-white/[0.06] px-4 pb-5 pt-4">
        <p class="text-sm text-mist">{d.checksumsText}</p>
        <CommandBox command={verify.cmd} prompt={verify.prompt} copyLabel={d.copy} copiedLabel={d.copied} />
        <ul class="space-y-2">
          {#each FILES[tab] as key (key)}
            {@const sum = release.sha256[key]}
            <li class="rounded-xl bg-white/[0.03] px-3.5 py-2.5 font-mono text-xs">
              <span class="text-cream/90">{ASSETS[key]}</span>
              <span class="mt-1 block break-all text-fog">
                {#if sum}
                  {sum}
                {:else}
                  <a href={latestAsset(`${ASSETS[key]}.sha256`)} class="text-gold-300 underline-offset-4 hover:underline">{ASSETS[key]}.sha256</a>
                {/if}
              </span>
            </li>
          {/each}
        </ul>
      </div>
    </details>
  </div>
</div>
