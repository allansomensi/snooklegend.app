<script lang="ts">
  // The page's one download dialog: what to do once the file is downloading
  // (the SmartScreen or Gatekeeper warnings), or the one-line installer for
  // macOS and Linux. Any download button on the page opens it
  // (lib/platform.svelte.ts).
  import type { Dict } from "../i18n";
  import { platform } from "../lib/platform.svelte";
  import { ASSETS, INSTALL_SH, latestAsset, MS_STORE_URL, type AssetKey } from "../lib/site";
  import { fmt } from "../lib/text";
  import BrandIcon from "./BrandIcon.svelte";
  import CommandBox from "./CommandBox.svelte";
  import Icon from "./Icon.svelte";
  import Rich from "./Rich.svelte";

  type Props = {
    t: Pick<Dict, "modal" | "download" | "os">;
    version: string;
    sizes: Record<AssetKey, string>;
  };

  let { t, version, sizes }: Props = $props();

  let dialog: HTMLDialogElement | undefined = $state();
  const m = $derived(t.modal);
  const d = $derived(t.download);
  const target = $derived(platform.target);

  // Opens when a download is asked for (also one asked for before this island woke up).
  $effect(() => {
    if (platform.asked === 0 || !platform.target) return;
    const el = dialog;
    requestAnimationFrame(() => {
      if (el && !el.open) el.showModal();
    });
  });

  const close = () => dialog?.close();

  function onBackdrop(e: MouseEvent) {
    // A click on the backdrop (the dialog itself, outside its content) closes it.
    if (e.target === e.currentTarget) close();
  }

  const steps = $derived(
    !target
      ? []
      : target.kind === "file"
        ? target.os === "windows"
          ? m.windows
          : target.os === "mac"
            ? m.mac
            : m.linux
        : target.os === "mac"
          ? d.mac.steps
          : d.linux.steps,
  );

  const files = $derived(
    target?.os === "mac"
      ? ([
          ["macArm", d.mac.arm, platform.arch !== "x64"],
          ["macIntel", d.mac.intel, platform.arch === "x64"],
        ] as const)
      : ([
          ["linuxX64", d.linux.x64, platform.arch !== "arm64"],
          ["linuxArm", d.linux.arm, platform.arch === "arm64"],
        ] as const),
  );
</script>

<dialog
  bind:this={dialog}
  aria-labelledby="dl-title"
  onclick={onBackdrop}
  class="m-auto max-h-[calc(100dvh-1.5rem)] w-[min(100vw-1.5rem,36rem)] overflow-y-auto rounded-[1.75rem] bg-ink-850 p-0 text-cream shadow-[0_40px_120px_-20px_rgb(0_0_0/0.9)] ring-1 ring-white/10 backdrop:cursor-pointer"
>
  {#if target}
    <div class="relative">
      <div class="pointer-events-none absolute inset-x-0 top-0 h-40 bg-[radial-gradient(60%_100%_at_50%_0%,rgb(36_163_91/0.28),transparent)]"></div>
      <div class="relative flex items-start gap-4 p-6 pb-2 sm:p-8 sm:pb-2">
        <div class="grid size-12 shrink-0 place-items-center rounded-2xl bg-felt-600/20 text-felt-300 ring-1 ring-felt-400/30">
          {#if target.kind === "file"}
            <Icon name="download" class="size-6 animate-[bounce_1.6s_ease-in-out_2]" />
          {:else}
            <Icon name="terminal" class="size-6" />
          {/if}
        </div>
        <div class="min-w-0 flex-1 pt-0.5">
          <p class="flex items-center gap-2 text-sm text-mist">
            <BrandIcon name={target.os === "windows" ? "windows" : target.os === "mac" ? "apple" : "linux"} />
            {t.os[target.os]} · {fmt(d.version, { version })}
          </p>
          <h2 id="dl-title" class="font-display text-2xl font-bold tracking-tight sm:text-[1.7rem]">
            {target.kind === "file" ? m.title : m.titleCommand}
          </h2>
        </div>
        <button
          type="button"
          onclick={close}
          class="-mr-2 -mt-1 grid size-10 place-items-center rounded-full text-mist transition hover:bg-white/10 hover:text-cream"
          aria-label={m.close}
        >
          <Icon name="x" class="size-5" />
        </button>
      </div>

      <div class="relative space-y-6 p-6 pt-4 sm:p-8 sm:pt-5">
        {#if target.kind === "command"}
          <p class="text-mist">{target.os === "mac" ? d.mac.cmdText : d.linux.cmdText}</p>
          <CommandBox command={INSTALL_SH} copyLabel={d.copy} copiedLabel={d.copied} />
        {/if}

        <ol class="space-y-4">
          {#each steps as step, i (i)}
            <li class="flex gap-4">
              <span
                class="grid size-7 shrink-0 place-items-center rounded-full bg-gold-400/15 font-display text-sm font-bold text-gold-300 ring-1 ring-gold-400/30"
              >
                {i + 1}
              </span>
              <p class="pt-0.5 leading-relaxed text-cream/90"><Rich text={step} /></p>
            </li>
          {/each}
        </ol>

        {#if target.kind === "file" && target.os === "windows"}
          <!-- A small picture of the SmartScreen window, with the two clicks to make. -->
          <div aria-hidden="true" class="overflow-hidden rounded-2xl ring-1 ring-white/10">
            <div class="bg-[#1f5fa8] px-5 pb-4 pt-5 text-white">
              <p class="text-[17px] font-semibold tracking-tight">{m.smartscreen.title}</p>
              <p class="mt-2 text-[12px] leading-snug text-white/80">{m.smartscreen.text}</p>
              <p class="mt-2 inline-flex items-center gap-2 text-[12px] font-semibold underline decoration-white/60 underline-offset-2">
                <span class="relative">
                  {m.smartscreen.more}
                  <span class="absolute -inset-x-2 -inset-y-1 rounded-md ring-2 ring-gold-300 [animation:var(--animate-glow)]"></span>
                </span>
                <span class="rounded-full bg-gold-300 px-1.5 text-[10px] font-bold text-[#2b1a05] no-underline">1</span>
              </p>
            </div>
            <div class="flex items-center justify-end gap-2 bg-[#1a4f8c] px-5 py-3">
              <span
                class="inline-flex items-center gap-2 rounded-[3px] bg-white/90 px-3 py-1.5 text-[12px] font-semibold text-[#1a1a1a] ring-2 ring-gold-300"
              >
                {m.smartscreen.run}
                <span class="rounded-full bg-gold-400 px-1.5 text-[10px] font-bold text-[#2b1a05]">2</span>
              </span>
              <span class="rounded-[3px] bg-white/15 px-3 py-1.5 text-[12px] text-white/90">{m.smartscreen.dont}</span>
            </div>
          </div>
          <a
            href={MS_STORE_URL}
            target="_blank"
            rel="noopener"
            class="flex items-center gap-3 rounded-2xl bg-white/[0.04] p-4 text-sm ring-1 ring-white/10 transition hover:bg-white/[0.07]"
          >
            <BrandIcon name="microsoft" class="size-5 shrink-0" />
            <span class="flex-1 text-cream/90">{m.windowsAlt}</span>
            <Icon name="arrowUpRight" class="size-4 text-mist" />
          </a>
        {/if}

        {#if target.kind === "file" && target.os === "mac"}
          <div class="space-y-3 rounded-2xl bg-white/[0.04] p-4 ring-1 ring-white/10">
            <p class="text-sm text-cream/90">{m.macAlt}</p>
            <CommandBox command={INSTALL_SH} copyLabel={d.copy} copiedLabel={d.copied} />
          </div>
        {/if}

        {#if target.kind === "command"}
          <div class="rounded-2xl bg-white/[0.03] p-4 ring-1 ring-white/10">
            <p class="mb-3 text-sm font-semibold text-cream/90">{target.os === "mac" ? d.mac.fileTitle : d.linux.fileTitle}</p>
            <div class="grid gap-2">
              {#each files as [key, label, primary] (key)}
                <a
                  href={latestAsset(ASSETS[key])}
                  class="btn btn-ghost h-11 justify-between rounded-xl px-4 text-sm {primary ? 'ring-1 ring-felt-400/40' : ''}"
                >
                  <span class="flex min-w-0 items-center gap-2.5">
                    <Icon name="download" class="size-4 shrink-0" />
                    <span class="truncate">{label}</span>
                  </span>
                  <span class="text-xs font-normal text-mist">{sizes[key]}</span>
                </a>
              {/each}
            </div>
            {#if target.os === "mac"}
              <p class="mt-3 text-xs leading-relaxed text-fog">{d.mac.whichMac}</p>
            {/if}
          </div>
        {/if}

        <div class="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-5 text-sm">
          {#if target.kind === "file"}
            <p class="text-mist">
              {m.notStarted}
              <a href={latestAsset(ASSETS[target.asset])} class="font-semibold text-gold-300 underline-offset-4 hover:underline">{m.retry}</a>
            </p>
          {:else}
            <span></span>
          {/if}
          <p class="font-display font-semibold text-felt-300">{m.enjoy}</p>
        </div>
      </div>
    </div>
  {/if}
</dialog>
