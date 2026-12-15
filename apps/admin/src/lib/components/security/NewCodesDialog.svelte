<script lang="ts">
  import { ShieldCheck } from "@lucide/svelte";
  import { locale } from "#lib/locale.svelte.ts";
  import Btn from "#lib/ui/Btn.svelte";
  import Modal from "#lib/ui/Modal.svelte";
  import RecoveryCodes from "./RecoveryCodes.svelte";

  /** The recovery codes just made, shown once. */
  let { codes, username, onClose }: { codes: string[]; username: string; onClose: () => void } = $props();
  const { t } = locale;
</script>

{#snippet footer()}<Btn label={t("Done")} kind="primary" onclick={onClose} />{/snippet}

<Modal title={t("Your new recovery codes")} text={t("Keep them somewhere safe. Each one signs you in once if you lose your phone. They are not shown again.")}
  icon={ShieldCheck} tone="success" {onClose} {footer}>
  <RecoveryCodes {codes} {username} />
</Modal>
