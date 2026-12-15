<script lang="ts">
  import { locale } from "#lib/locale.svelte.ts";
  import { session } from "#lib/session.svelte.ts";
  import Card from "#lib/ui/Card.svelte";
  import "#lib/styles/moderation.css";

  /** What each answer to a report does, as the server does it. */
  const { t } = locale;
</script>

<Card class="inset flat">
  <div class="card-body mod-how">
    <b>{t("How answers work")}</b>
    <ul>
      <li>{t("A sanction (warn, mute, ban) closes the report with what was done; the note is added to it.")}</li>
      <li>{t("Whoever reported the player hears that the staff acted, never how. A dismissal tells nobody.")}</li>
      <li>{session.isAdmin ? t("Only administrators act on staff members.") : t("Reports about you, or about staff members, are answered by an administrator.")}</li>
    </ul>
  </div>
</Card>
