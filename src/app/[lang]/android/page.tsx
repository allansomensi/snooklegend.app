import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { androidMetadata, AndroidRoutePage } from "@/components/PageRoutes";
import { isLocale } from "@/i18n";

// Only in the language(s) whose word this is.
export const dynamicParams = false;
export function generateStaticParams() {
  return [{ lang: "pt" }, { lang: "es" }];
}

export async function generateMetadata({ params }: PageProps<"/[lang]/android">): Promise<Metadata> {
  const { lang } = await params;
  return isLocale(lang) && lang !== "en" ? androidMetadata(lang) : {};
}

export default async function Page({ params }: PageProps<"/[lang]/android">) {
  const { lang } = await params;
  if (!isLocale(lang) || lang === "en") notFound();
  return <AndroidRoutePage locale={lang} />;
}
