<script lang="ts">
  import { ExternalLink } from "@lucide/svelte";
  import { locale } from "#lib/locale.svelte.ts";
  import CopyButton from "./CopyButton.svelte";
  import QrImage from "./QrImage.svelte";

  /** Adding the portal to an authenticator app: the QR code, the link that
   * opens the app on this phone, and the secret to type. */
  let { secret, uri }: { secret: string; uri: string } = $props();
  const { t } = locale;
  /** The secret in groups of four, as apps show and take it. */
  const grouped = $derived(secret.replace(/(.{4})/g, "$1 ").trim());
</script>

<div class="two-step-setup">
  <ol class="two-step-list">
    <li>{t("Install an authenticator app on your phone: Google Authenticator, Microsoft Authenticator, 1Password, Authy or another.")}</li>
    <li>{t("Scan this code with it. On this phone, tap “Open in the app” instead, or type the key.")}</li>
    <li>{t("Type the 6-digit code the app shows.")}</li>
  </ol>
  <div class="two-step-qr"><QrImage text={uri} label={t("QR code for the authenticator app")} /></div>
  <div class="two-step-key">
    <span class="hint">{t("Key")}</span>
    <code class="mono">{grouped}</code>
  </div>
  <div class="two-step-actions">
    <a class="btn" href={uri}><ExternalLink class="icon" aria-hidden="true" />{t("Open in the app")}</a>
    <CopyButton text={secret} label={t("Copy the key")} />
  </div>
</div>
