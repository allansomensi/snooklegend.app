<script lang="ts">
  import { LayoutDashboard } from "@lucide/svelte";
  import { page } from "$app/state";
  import BrandMark from "#lib/components/shell/BrandMark.svelte";
  import { locale } from "#lib/locale.svelte.ts";

  const { t } = locale;
</script>

<!-- What went wrong outside the portal's frame (the frame has its own page
     for an address it doesn't have: (portal)/[...missing]). -->
<div class="login">
  <main class="login-card adm-missing-card">
    <BrandMark />
    <h1>{page.status === 404 ? t("Nothing here") : t("This page couldn't be loaded.")}</h1>
    <p class="muted">{page.error?.message}</p>
    <a class="btn primary" href="/dashboard"><LayoutDashboard class="icon" aria-hidden="true" />{t("Dashboard")}</a>
  </main>
</div>
