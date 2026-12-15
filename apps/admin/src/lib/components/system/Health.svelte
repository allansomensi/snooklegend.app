<script lang="ts" module>
  import type { Snippet } from "svelte";

  type Tone = "ok" | "warn" | "bad";

  interface Check {
    key: string;
    tone: Tone;
    label: string;
    text: string;
    side?: string | Snippet;
  }

  // The worst first, then the order of the checks.
  const ORDER: Record<Tone, number> = { bad: 0, warn: 1, ok: 2 };
</script>

<script lang="ts">
  import { CircleCheck, CircleX, HeartPulse, TriangleAlert } from "@lucide/svelte";
  import { locale } from "#lib/locale.svelte.ts";
  import type { System } from "#lib/types.ts";
  import Badge from "#lib/ui/Badge.svelte";
  import Card from "#lib/ui/Card.svelte";
  import CardHead from "#lib/ui/CardHead.svelte";
  import TimeAgo from "#lib/ui/TimeAgo.svelte";

  /** The server's health, each part a light: worst first in the summary. */
  let { s }: { s: System } = $props();

  const { t, tf, tn, fmtNum } = locale;

  const checks = $derived.by(() => {
    const oneAddress = s.online >= 4 && s.addresses === 1;
    const list: Check[] = [
      {
        key: "db", label: t("Storage"), tone: s.persistent ? "ok" : "bad",
        text: s.persistent ? t("Accounts and games are saved in PostgreSQL") : t("Everything is kept in memory: nothing is saved"),
      },
      { key: "games", label: t("New games"), tone: s.draining ? "bad" : "ok", text: s.draining ? t("Restarting: no new games") : t("Taking new games") },
      {
        key: "writes", label: t("Writes to the database"), tone: s.pending_writes > 50 ? "warn" : "ok",
        text: tn(s.pending_writes, "{n} write waiting", "{n} writes waiting"),
      },
      {
        key: "addresses", label: t("Players' addresses"), tone: oneAddress ? "warn" : "ok",
        text: oneAddress ? t("Every player comes from one address: set SNOOK_LEGEND_CLIENT_IP_HEADER") : t("Players' addresses are told apart"),
      },
      {
        key: "versions", label: t("Game versions"), tone: "ok",
        text: tf("Only version {p} of the game is let in", { p: s.oldest_protocol === s.protocol ? s.protocol : s.oldest_protocol + "–" + s.protocol }),
      },
    ];

    // Card payments: off, in Stripe's test mode (nothing is charged), or on.
    if (!s.stripe) list.push({ key: "stripe", label: t("Card payments"), tone: "warn", text: t("Card payments (Stripe) are off") });
    else if (s.stripe_test) {
      list.push({
        key: "stripe", label: t("Card payments"), tone: "warn", text: t("Card payments (Stripe) are in test mode: no card is really charged"),
        side: t("test key (sk_test_)"),
      });
    } else list.push({ key: "stripe", label: t("Card payments"), tone: "ok", text: t("Card payments (Stripe) are on") });

    // Purchases in the Microsoft Store: the Store's game decides whether it
    // sells (its package, built with MSSTORE_PURCHASES on or off); the server
    // only needs its settings to credit them. Both are shown.
    const game = s.msstore_game;
    const store = (tone: Tone, text: string, side?: string | Snippet) => list.push({ key: "store", label: t("Microsoft Store"), tone, text, side });
    if (game && !game.sales) {
      store("warn", s.msstore
        ? t("Microsoft Store purchases are off: the Store's game sells nothing (the server is ready for them)")
        : t("Microsoft Store purchases are off: the Store's game sells nothing"), storeSeen);
    } else if (game && game.sales) {
      if (s.msstore) store("ok", t("Microsoft Store purchases are on"), storeSeen);
      else store("bad", t("The Store's game sells add-ons, but the server has no Store settings: purchases are not credited"), storeSeen);
    } else {
      // No Store game since the server started (or one older than 0.11.1,
      // which doesn't say): only the server's side is known.
      store("warn", s.msstore
        ? t("The server is ready for Microsoft Store purchases; whether the Store's game sells is not known yet")
        : t("Microsoft Store purchases are off"), t("no Store game since the restart"));
    }
    return list;
  });

  const bad = $derived(checks.filter((c) => c.tone === "bad").length);
  const warn = $derived(checks.filter((c) => c.tone === "warn").length);
  const sorted = $derived(checks.toSorted((a, b) => ORDER[a.tone] - ORDER[b.tone]));
</script>

{#snippet storeSeen()}
  {#if s.msstore_game}{t("Store game seen")} <TimeAgo at={s.msstore_game.seen_at} />{/if}
{/snippet}

<Card class={["adm-health", bad ? "bad" : warn ? "warn" : "ok"]}>
  <CardHead title={t("Health")} icon={HeartPulse}
    sub={tf("{ok} of {all} checks fine · checked every 30 seconds", { ok: fmtNum(checks.length - bad - warn), all: fmtNum(checks.length) })}>
    {#if bad}
      <Badge kind="danger" icon={CircleX}>{tn(bad, "{n} needs action", "{n} need action")}</Badge>
    {:else if warn}
      <Badge kind="warning" icon={TriangleAlert}>{tn(warn, "{n} worth a look", "{n} worth a look")}</Badge>
    {:else}
      <Badge kind="success" icon={CircleCheck}>{t("All fine")}</Badge>
    {/if}
  </CardHead>
  <ul class="adm-lights">
    {#each sorted as c (c.key)}
      <!-- A light (green, amber, red, each with its own mark), what is
           checked, how it is, and a detail on the right. -->
      {@const Icon = c.tone === "ok" ? CircleCheck : c.tone === "warn" ? TriangleAlert : CircleX}
      {@const word = c.tone === "ok" ? t("Fine") : c.tone === "warn" ? t("Worth a look") : t("Needs action")}
      <li class={["adm-light", c.tone]}>
        <span class="adm-light-mark" title={word}>
          <Icon class="icon" aria-hidden="true" />
          <span class="sr-only">{word}</span>
        </span>
        <div class="adm-light-main">
          <b>{c.label}</b>
          <span>{c.text}</span>
        </div>
        {#if c.side}
          <span class="adm-light-side">{#if typeof c.side === "string"}{c.side}{:else}{@render c.side()}{/if}</span>
        {/if}
      </li>
    {/each}
  </ul>
</Card>
