import { locale } from "#lib/locale.svelte.ts";
import { toast } from "#lib/toasts.svelte.ts";

/** Copies a text, and says whether it worked. */
export function copy(text: string) {
  const { t } = locale;
  if (!navigator.clipboard?.writeText) {
    toast(t("Couldn't copy."), "error");
    return;
  }
  navigator.clipboard.writeText(text).then(
    () => toast(t("Copied.")),
    () => toast(t("Couldn't copy."), "error"),
  );
}
