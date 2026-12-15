<script lang="ts">
  import { ChevronDown, PanelLeftClose, PanelLeftOpen, X } from "@lucide/svelte";
  import { ApiError } from "#lib/api.ts";
  import { layoutPrefs } from "#lib/layout-prefs.svelte.ts";
  import { locale } from "#lib/locale.svelte.ts";
  import { navFor, sectionHref, type NavItem } from "#lib/nav.ts";
  import { overviewQuery } from "#lib/overview.svelte.ts";
  import { session } from "#lib/session.svelte.ts";
  import Btn from "#lib/ui/Btn.svelte";
  import BrandMark from "./BrandMark.svelte";

  let { section, onClose }: { section: string; onClose: () => void } = $props();

  const { t, tn, tf, fmtNum, fmtDuration } = locale;
  const counts = overviewQuery();
  const reachable = $derived(!(counts.error instanceof ApiError && counts.error.status === 0));
  const o = $derived(counts.data);
  const reports = $derived(o?.stored.open_reports || 0);
  const rail = $derived(layoutPrefs.rail);

  // The groups, each with its sections.
  const groups = $derived.by(() => {
    const out: { name: string; items: NavItem[] }[] = [];
    for (const n of navFor(session.me?.role)) {
      if ("group" in n) out.push({ name: n.group, items: [] });
      else out[out.length - 1]?.items.push(n);
    }
    return out;
  });
  const reportsTip = (c: number) => tn(c, "{n} open report", "{n} open reports");
</script>

<aside class="sidebar" id="sections" aria-label={t("Sections")}>
  <div class="sidebar-top">
    <a class="brand" href="/dashboard" title={rail ? "Snook Legend · " + t("Staff portal") : undefined}>
      <BrandMark />
      <span class="brand-text">
        <b>Snook Legend</b>
        <span>{t("Staff portal")}</span>
      </span>
    </a>
    <Btn label={t("Close")} kind="ghost sidebar-close" icon={X} iconOnly onclick={onClose} />
  </div>
  <nav>
    {#each groups as g (g.name)}
      <!-- The group of the page shown never hides it. -->
      {@const open = !layoutPrefs.folded.includes(g.name) || g.items.some((n) => n.id === section)}
      {@const id = "nav-" + g.name.toLowerCase().replace(/\W+/g, "-")}
      <div>
        <button type="button" class="nav-group" aria-expanded={open} aria-controls={id} onclick={() => layoutPrefs.toggleGroup(g.name)}>
          {t(g.name)}
          <ChevronDown class="icon" aria-hidden="true" />
        </button>
        <div class="nav-items" {id} hidden={!open}>
          {#each g.items as n (n.id)}
            {@const c = n.count === "reports" ? reports : 0}
            {@const on = section === n.id}
            <a class={["nav-link", on && "on"]} href={sectionHref(n.id)} aria-current={on ? "page" : undefined}
              title={rail ? t(n.label) + (c ? " · " + reportsTip(c) : "") : undefined}>
              <n.icon class="icon" aria-hidden="true" />
              <span class="grow ellipsis">{t(n.label)}</span>
              {#if c}<span class="nav-count" title={reportsTip(c)}>{c > 99 ? "99+" : fmtNum(c)}</span>{/if}
            </a>
          {/each}
        </div>
      </div>
    {/each}
  </nav>
  <div class="sidebar-foot">
    <div class="server-card" title={o ? tf("Server {version}", { version: o.version }) : undefined}>
      <span class={["live-dot", !reachable && "off"]}>
        {reachable ? (o ? tn(o.online, "{n} player online", "{n} players online") : t("Connected")) : t("Server unreachable")}
      </span>
      {#if o?.version}
        <span class="server-more">{tf("Server {version}", { version: o.version })} · {tf("up for {time}", { time: fmtDuration(o.uptime_secs) })}</span>
      {/if}
    </div>
    <Btn label={rail ? t("Expand the sidebar") : t("Collapse the sidebar")} kind="ghost sm rail-toggle" icon={rail ? PanelLeftOpen : PanelLeftClose} iconOnly
      onclick={() => layoutPrefs.set({ rail: !rail })} />
  </div>
</aside>
