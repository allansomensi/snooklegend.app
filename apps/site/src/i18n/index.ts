import en, { type Dict } from "./en";
import es from "./es";
import pt from "./pt";

export type { Dict };

export const LOCALES = ["en", "pt", "es"] as const;
export type Locale = (typeof LOCALES)[number];

export const LOCALE_INFO: Record<
  Locale,
  {
    name: string;
    short: string;
    /** `<html lang>`, and the language of numbers and dates. */
    htmlLang: string;
    /**
     * The `hreflang` codes this language's pages answer for: Brazilian
     * Portuguese, and Portuguese anywhere else too (there's no other
     * Portuguese version).
     */
    hreflang: readonly string[];
    og: string;
    /** Its home page. */
    path: string;
  }
> = {
  en: { name: "English", short: "EN", htmlLang: "en", hreflang: ["en"], og: "en_US", path: "/" },
  pt: { name: "Português", short: "PT", htmlLang: "pt-BR", hreflang: ["pt-BR", "pt"], og: "pt_BR", path: "/pt/" },
  es: { name: "Español", short: "ES", htmlLang: "es", hreflang: ["es"], og: "es_ES", path: "/es/" },
};

const DICTS: Record<Locale, Dict> = { en, pt, es };

export function getDict(locale: Locale): Dict {
  return DICTS[locale];
}

export { fmt } from "../lib/text";
