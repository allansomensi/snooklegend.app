<script lang="ts">
  import { Ban, MicOff } from "@lucide/svelte";
  import { nowSecs } from "#lib/format.ts";
  import { locale } from "#lib/locale.svelte.ts";
  import type { UserRow } from "#lib/types.ts";
  import Badge from "./Badge.svelte";
  import RoleBadge from "./RoleBadge.svelte";

  let { u, online = true }: { u: Partial<UserRow>; online?: boolean } = $props();
  const { t } = locale;
  const now = nowSecs();
</script>

<span class="badges">
  {#if online && u.online}<Badge kind="success dot">{t("Online")}</Badge>{/if}
  {#if u.role && u.role !== "player"}<RoleBadge role={u.role} />{/if}
  {#if u.banned_until && u.banned_until > now}<Badge kind="danger" icon={Ban}>{t("Banned")}</Badge>{/if}
  {#if u.muted_until && u.muted_until > now}<Badge kind="warning" icon={MicOff}>{t("Muted")}</Badge>{/if}
  {#if u.deleted_at}<Badge>{t("Deleted")}</Badge>{/if}
</span>
