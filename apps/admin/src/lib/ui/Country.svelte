<script lang="ts">
  import { locale } from "#lib/locale.svelte.ts";
  import Flag from "./Flag.svelte";

  let { code }: { code?: string | null | undefined } = $props();
  const { countryName } = locale;
</script>

<span class="nowrap" title={code || ""}><Flag {code} />{code ? " " : ""}{countryName(code)}</span>
