import { BadgeCheck, Download, ExternalLink, Heart, Users } from "lucide-react";
import { fmt, getDict, type Locale } from "@/i18n";
import { pagePath, pathsOf } from "@/lib/routes";
import { PLAY_TESTING_URL, PLAY_URL, TESTERS_GROUP_URL } from "@/lib/site";
import { faqEntities } from "@/lib/structured-data";
import { Breadcrumbs, JsonLd, PageHeader, SiteFrame } from "./SiteFrame";

/** Each step's link and icon, in order: the group, the test's page, the game on Google Play. */
const STEPS = [
  { href: TESTERS_GROUP_URL, Icon: Users },
  { href: PLAY_TESTING_URL, Icon: BadgeCheck },
  { href: PLAY_URL, Icon: Download },
] as const;

/**
 * The test on Android (Google Play's closed test): the three steps to join it, each a button to
 * its page, and the questions testers ask. Short to type (`/android/`): the game's board points
 * here, where links can't be tapped.
 */
export function AndroidPage({ locale }: { locale: Locale }) {
  const d = getDict(locale);
  const t = d.android;
  const path = pagePath(locale, "android");
  return (
    <SiteFrame locale={locale} paths={pathsOf((l) => pagePath(l, "android"))}>
      <JsonLd data={{ "@context": "https://schema.org", "@type": "FAQPage", mainEntity: faqEntities(t.faq) }} />
      <Breadcrumbs locale={locale} items={[{ name: t.shortTitle, path }]} />
      <div className="container-page mt-8">
        <PageHeader kicker={t.kicker} title={t.heading} sub={t.sub} />

        <ol className="mx-auto mt-12 grid max-w-5xl gap-5 md:grid-cols-3">
          {t.steps.map((s, i) => {
            const { href, Icon } = STEPS[i];
            return (
              <li key={s.title} className="flex flex-col rounded-3xl bg-ink-850/70 p-6 ring-1 ring-white/[0.07]">
                <span className="flex items-center gap-3">
                  <span className="grid size-11 shrink-0 place-items-center rounded-full bg-gold-400/15 ring-1 ring-gold-400/30">
                    <Icon className="size-5 text-gold-400" aria-hidden />
                  </span>
                  <span className="text-[13px] font-semibold uppercase tracking-wider text-gold-400">{fmt(t.step, { n: i + 1 })}</span>
                </span>
                <h2 className="mt-4 font-display text-xl font-bold tracking-tight text-cream">{s.title}</h2>
                <p className="mt-2 flex-1 text-[15px] leading-relaxed text-mist">{s.text}</p>
                <a
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`btn mt-5 h-12 px-5 text-[15px] ${i === 1 ? "btn-felt" : "btn-ghost"}`}
                >
                  {s.button}
                  <ExternalLink className="size-4" aria-hidden />
                </a>
              </li>
            );
          })}
        </ol>

        <section aria-labelledby="questions" className="mx-auto mt-16 max-w-3xl">
          <h2 id="questions" className="font-display text-2xl font-bold tracking-tight text-cream">
            {t.faqTitle}
          </h2>
          <dl className="mt-6 space-y-5">
            {t.faq.map((f) => (
              <div key={f.q} className="rounded-2xl bg-white/[0.03] p-5 ring-1 ring-white/[0.07]">
                <dt className="font-semibold text-cream">{f.q}</dt>
                <dd className="mt-1.5 text-[15px] leading-relaxed text-mist">{f.a}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-10 text-balance text-center text-[15px] text-cream/80">
            <Heart className="mr-1.5 inline size-4 fill-[#e2685a] align-[-2px] text-[#e2685a]" aria-hidden />
            {t.thanks}
          </p>
        </section>
      </div>
    </SiteFrame>
  );
}
