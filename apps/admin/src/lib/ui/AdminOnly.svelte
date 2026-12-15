<script lang="ts">
  import { locale } from "#lib/locale.svelte.ts";
  const { t } = locale;
</script>

<!-- Where the server leaves out what only administrators see. -->
<span class="faint">{t("Visible to administrators only")}</span>
