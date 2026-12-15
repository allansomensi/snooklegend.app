<script lang="ts">
  import { locale } from "#lib/locale.svelte.ts";
  import { clientName, platformIcon } from "#lib/platform.ts";
  import type { ClientUse } from "#lib/types.ts";
  import Badge from "#lib/ui/Badge.svelte";

  /**
   * Every game an account has signed in with (the latest first), a badge
   * each: the one that signed in last in colour, the others plain. A badge's
   * tip has its version and processor, when it first and last signed in and
   * how many times.
   */
  let { clients }: { clients: ClientUse[] } = $props();
  const { t, tf, tn, fmtDate } = locale;

  const tip = (c: ClientUse, k: number) =>
    [
      [clientName(c), c.version, c.arch].filter(Boolean).join(" · ") + (k === 0 && clients.length > 1 ? " · " + t("used last") : ""),
      tf("First seen {first} · last seen {last}", { first: fmtDate(c.first_seen), last: fmtDate(c.last_seen) }),
      tn(c.sign_ins, "{n} sign-in", "{n} sign-ins"),
    ].join("\n");
</script>

<span class="badges">
  {#each clients as c, k (c.platform + "/" + c.channel)}
    <Badge kind={k === 0 ? "info" : ""} icon={platformIcon(c.platform)} title={tip(c, k)}>{clientName(c)}</Badge>
  {/each}
</span>
