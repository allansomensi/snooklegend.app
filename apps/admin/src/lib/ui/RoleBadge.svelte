<script lang="ts">
  import { Shield } from "@lucide/svelte";
  import type { Role } from "#lib/types.ts";
  import { roleLabel } from "#lib/words.ts";
  import Badge from "./Badge.svelte";

  let { role }: { role: Role | string } = $props();
</script>

<Badge kind={role === "admin" ? "danger" : "info"} icon={Shield}>{roleLabel(role)}</Badge>
