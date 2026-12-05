// The twelve leagues on the home page: their emblems from Rookie to Legend,
// the rating each starts at, and the game's ceremony for a new one. The
// rating page (`/rating/`) has the rest: coins, items, the provisional games.

import { ArrowRight, Check } from "lucide-react";
import { fmt, type Dict, type Locale } from "@/i18n";
import { ELO } from "@/lib/rating";
import { TIERS } from "@/lib/ranking";
import { pagePath } from "@/lib/routes";
import { shotCaption } from "@/lib/shots";
import { LeagueEmblem } from "./League";
import { SectionHeading } from "./Section";
import { Shot } from "./Shot";

export function Leagues({ t, shotsDir, locale }: { t: Dict; shotsDir: string; locale: Locale }) {
  const l = t.leagues;
  return (
    <section id="leagues" aria-labelledby="leagues-title" className="defer-render relative py-24 [--defer-size:1500px] sm:py-32">
      <div className="pointer-events-none absolute inset-x-0 top-1/3 -z-10 mx-auto h-[36rem] max-w-5xl bg-[radial-gradient(closest-side,rgb(232_188_94/0.10),transparent)]" />
      <div className="container-page">
        <SectionHeading id="leagues-title" kicker={l.kicker} title={l.title} sub={l.sub} />

        {/* The road: Rookie first, Legend last */}
        <ol className="mx-auto mt-14 grid max-w-5xl grid-cols-3 gap-2 sm:grid-cols-4 sm:gap-3 lg:grid-cols-6">
          {TIERS.map((tier, i) => (
            <li
              key={tier.key}
              data-reveal
              style={{ ["--reveal-delay" as string]: `${(i % 6) * 50}ms` }}
              className="flex flex-col items-center rounded-2xl bg-white/[0.03] px-2 pb-3.5 pt-4 text-center ring-1 ring-white/[0.06]"
            >
              <LeagueEmblem league={tier.key} size={72} className="size-14 drop-shadow-[0_8px_14px_rgb(0_0_0/0.55)] sm:size-[72px]" />
              <span className="mt-2.5 text-[13px] font-semibold leading-tight sm:text-sm" style={{ color: tier.color }}>
                {t.ranking.tiers[tier.key]}
              </span>
              <span className="mt-0.5 text-[12px] tabular-nums text-fog">
                {fmt(l.from, { n: Number.isFinite(tier.min) ? tier.min : ELO.initialRating })}
              </span>
            </li>
          ))}
        </ol>

        <div data-reveal className="mx-auto mt-5 grid max-w-5xl items-center gap-6 overflow-hidden rounded-3xl bg-white/[0.03] p-5 ring-1 ring-white/[0.07] sm:p-6 lg:grid-cols-[1.4fr_1fr]">
          <div className="overflow-hidden rounded-2xl ring-1 ring-white/10">
            <Shot dir={shotsDir} name="11-league-up" alt={shotCaption(t.gallery.items, "11-league-up")} sizes="(max-width: 1024px) 100vw, 600px" />
          </div>
          <div className="px-1">
            <ul className="space-y-3">
              {l.points.map((p) => (
                <li key={p} className="flex items-start gap-3 text-[15px] leading-relaxed text-mist">
                  <Check className="mt-1 size-4 shrink-0 text-gold-300" aria-hidden="true" />
                  {p}
                </li>
              ))}
            </ul>
            <a href={pagePath(locale, "rating")} className="mt-5 inline-flex items-center gap-1.5 font-semibold text-gold-300 transition hover:text-gold-200">
              {l.more}
              <ArrowRight className="size-4" aria-hidden="true" />
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
