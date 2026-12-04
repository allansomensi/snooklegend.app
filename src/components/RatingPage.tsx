import { Plus } from "lucide-react";
import { fmt, getDict, LOCALE_INFO, type Locale } from "@/i18n";
import { formatNumber } from "@/lib/format";
import { LEAGUE_ITEMS } from "@/lib/game-data";
import { ELO, LEAGUE_PRIZES } from "@/lib/rating";
import { PROVISIONAL_CAP, PROVISIONAL_GAMES, rankingPath, TIERS } from "@/lib/ranking";
import { pagePath, pathsOf } from "@/lib/routes";
import { SITE_URL } from "@/lib/site";
import { faqEntities, ORG_ID, WEBSITE_ID } from "@/lib/structured-data";
import { LeagueEmblem } from "./League";
import { RatingCalculator } from "./RatingCalculator";
import { Breadcrumbs, DownloadCta, JsonLd, PageHeader, SiteFrame } from "./SiteFrame";

/** The rating calculator, and how the rating and the leagues work. */
export async function RatingPage({ locale }: { locale: Locale }) {
  const d = getDict(locale);
  const t = d.calc;
  const path = pagePath(locale, "rating");
  const jsonLd = [
    {
      "@context": "https://schema.org",
      "@type": "WebApplication",
      name: t.shortTitle,
      url: SITE_URL + path,
      description: t.description,
      applicationCategory: "GameApplication",
      operatingSystem: "Any",
      inLanguage: LOCALE_INFO[locale].htmlLang,
      browserRequirements: "Requires JavaScript",
      isAccessibleForFree: true,
      offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
      isPartOf: { "@id": WEBSITE_ID },
      publisher: { "@id": ORG_ID },
    },
    {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: faqEntities(t.faq),
    },
  ];
  return (
    <SiteFrame locale={locale} paths={pathsOf((l) => pagePath(l, "rating"))}>
      <JsonLd data={jsonLd} />
      <Breadcrumbs locale={locale} items={[{ name: d.ranking.title, path: rankingPath(locale) }, { name: t.shortTitle, path }]} />
      <div className="container-page mt-8">
        <PageHeader kicker={t.kicker} title={t.heading} sub={t.sub} />
        <div className="mx-auto mt-12 max-w-5xl">
          <RatingCalculator t={t} tiers={d.ranking.tiers} lang={LOCALE_INFO[locale].htmlLang} />

          <div className="mt-16 grid gap-12 lg:grid-cols-[1.2fr_1fr]">
            <section aria-labelledby="how">
              <h2 id="how" className="font-display text-2xl font-bold tracking-tight text-cream">
                {t.howTitle}
              </h2>
              <div className="mt-5 space-y-4 text-[16px] leading-[1.75] text-cream/80">
                {t.how.map((p, i) => (
                  <p key={i}>{p}</p>
                ))}
              </div>
            </section>
            <section aria-labelledby="leagues">
              <h2 id="leagues" className="font-display text-2xl font-bold tracking-tight text-cream">
                {t.leaguesTitle}
              </h2>
              <p className="mt-3 text-[15px] leading-relaxed text-mist">
                {fmt(t.leaguesSub, { n: PROVISIONAL_GAMES, league: d.ranking.tiers[PROVISIONAL_CAP] })}
              </p>
              <div className="mt-5 overflow-hidden rounded-2xl bg-ink-900/80 ring-1 ring-white/[0.07]">
                <table className="w-full border-collapse text-left">
                  <caption className="sr-only">{t.leaguesCaption}</caption>
                  <thead>
                    <tr className="border-b border-white/[0.06] align-bottom text-[11px] font-semibold uppercase tracking-[0.12em] text-fog sm:whitespace-nowrap">
                      <th scope="col" className="py-3 pl-3 pr-2 sm:pl-4">
                        {d.ranking.league}
                      </th>
                      <th scope="col" className="px-2 py-3 text-right">
                        {t.leagueStart}
                      </th>
                      <th scope="col" className="px-2 py-3 text-right">
                        {t.leagueCoins}
                      </th>
                      <th scope="col" className="py-3 pl-2 pr-3 sm:pr-4">
                        {t.leagueItem}
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {[...TIERS].reverse().map((tier) => {
                      const prize = LEAGUE_PRIZES[tier.key];
                      const item = LEAGUE_ITEMS[tier.key];
                      return (
                        <tr key={tier.key} className="border-b border-white/[0.04] last:border-0">
                          <th scope="row" className="py-1.5 pl-3 pr-2 font-normal sm:pl-4">
                            <span className="flex items-center gap-2.5 whitespace-nowrap sm:gap-3">
                              <LeagueEmblem league={tier.key} size={34} className="size-8 sm:size-[34px]" />
                              <span className="text-[14px] font-semibold sm:text-[15px]" style={{ color: tier.color }}>
                                {d.ranking.tiers[tier.key]}
                              </span>
                            </span>
                          </th>
                          <td className="px-2 py-1.5 text-right text-[14px] tabular-nums text-mist">
                            {Number.isFinite(tier.min) ? tier.min : ELO.initialRating}
                          </td>
                          {prize > 0 && item ? (
                            <>
                              <td className="whitespace-nowrap px-2 py-1.5 text-right text-[14px] font-semibold tabular-nums text-gold-200">
                                +{formatNumber(locale, prize)}
                              </td>
                              <td className="py-1.5 pl-2 pr-3 text-[14px] text-cream/80 sm:pr-4">{t.leagueItems[item.kind]}</td>
                            </>
                          ) : (
                            // The first league: nothing to win, everyone is in it from the start.
                            <td colSpan={2} className="py-1.5 pl-2 pr-3 text-right text-[13px] leading-tight text-fog sm:pr-4">
                              {t.start}
                            </td>
                          )}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>
          </div>

          <section aria-labelledby="calc-faq" className="mt-16">
            <h2 id="calc-faq" className="font-display text-2xl font-bold tracking-tight text-cream">
              {t.faqTitle}
            </h2>
            <div className="mt-5 divide-y divide-white/[0.08] border-y border-white/[0.08]">
              {t.faq.map((f, i) => (
                <details key={i} className="group">
                  <summary className="flex cursor-pointer items-center justify-between gap-6 py-5 text-left font-display text-lg font-semibold text-cream transition hover:text-gold-200">
                    <h3>{f.q}</h3>
                    <span className="grid size-8 shrink-0 place-items-center rounded-full bg-white/[0.05] ring-1 ring-white/10 transition duration-300 group-open:rotate-45 group-open:bg-gold-400/15 group-open:text-gold-300">
                      <Plus className="size-4" aria-hidden />
                    </span>
                  </summary>
                  <p className="max-w-3xl pb-6 pr-10 text-[15.5px] leading-relaxed text-mist">{f.a}</p>
                </details>
              ))}
            </div>
            <p className="mt-8 text-center">
              <a href={rankingPath(locale)} className="font-semibold text-gold-300 transition hover:text-gold-200">
                {d.player.toRanking} →
              </a>
            </p>
          </section>
        </div>
      </div>
      <DownloadCta locale={locale} text={t.cta} />
    </SiteFrame>
  );
}
