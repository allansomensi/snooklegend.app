// The test on Android (Google Play's closed test), put forward on the home
// page while it runs: a line under the hero's buttons, on every screen, and
// a section of its own. Both lead to its page (`/android/`), which has the
// steps. Take them away once the game is on Google Play.

import { ArrowRight, Check, Smartphone } from "lucide-react";
import type { Dict, Locale } from "@/i18n";
import { pagePath } from "@/lib/routes";

type Props = { t: Dict["android"]; locale: Locale };

/** The hero's line: "New · Snook Legend on Android: the test is open · Be a tester". */
export function AndroidPill({ t, locale }: Props) {
  return (
    <a
      href={pagePath(locale, "android")}
      style={{ ["--reveal-delay" as string]: "300ms" }}
      className="rise group mx-auto mt-7 flex w-fit max-w-full flex-wrap items-center justify-center gap-x-3 gap-y-2 rounded-[1.6rem] bg-felt-500/[0.14] p-1.5 text-left ring-1 ring-felt-400/45 transition hover:bg-felt-500/25 hover:ring-felt-300/70 sm:flex-nowrap sm:rounded-full"
    >
      <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-felt-400 px-2.5 py-1 text-[12px] font-bold uppercase tracking-[0.08em] text-ink-950">
        <Smartphone className="size-3.5" aria-hidden="true" />
        {t.pillNew}
      </span>
      <span className="px-1 text-[14px] font-medium text-cream sm:text-[15px]">{t.pill}</span>
      <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-cream px-4 py-1.5 text-[14px] font-semibold text-ink-950 transition group-hover:bg-white">
        {t.mobileButton}
        <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
      </span>
    </a>
  );
}

/** The section: what the test is, and a phone with the game on it. */
export function AndroidTest({ t, locale, shotsDir }: Props & { shotsDir: string }) {
  return (
    <section id="android" aria-labelledby="android-title" className="relative py-12 sm:py-20">
      <div className="container-page">
        <div
          data-reveal
          className="relative isolate grid items-center gap-10 overflow-hidden rounded-[2rem] bg-ink-900/85 p-6 shadow-[0_40px_100px_-40px_rgb(15_108_57/0.7)] ring-1 ring-felt-400/25 sm:p-10 lg:grid-cols-[1fr_1.2fr] lg:gap-12 lg:p-14"
        >
          <div className="pointer-events-none absolute -right-24 -top-24 -z-10 size-[34rem] bg-[radial-gradient(closest-side,rgb(36_163_91/0.28),transparent)]" />
          <div className="pointer-events-none absolute -bottom-40 -left-24 -z-10 size-[30rem] bg-[radial-gradient(closest-side,rgb(232_188_94/0.10),transparent)]" />

          <div>
            <p className="kicker">{t.kicker}</p>
            <h2
              id="android-title"
              className="mt-4 text-balance font-display text-[2.1rem] font-extrabold leading-[1.04] tracking-[-0.03em] text-cream sm:text-5xl"
            >
              {t.heading}
            </h2>
            <p className="mt-5 text-pretty text-[17px] leading-relaxed text-mist">{t.homeText}</p>
            <ul className="mt-6 space-y-2.5">
              {t.homePoints.map((p) => (
                <li key={p} className="flex items-center gap-2.5 text-[15px] text-cream/85">
                  <Check className="size-4 shrink-0 text-felt-400" aria-hidden="true" />
                  {p}
                </li>
              ))}
            </ul>
            <a href={pagePath(locale, "android")} className="btn btn-felt mt-8 h-14 px-7 text-[17px]">
              <Smartphone className="size-5" aria-hidden="true" />
              {t.mobileButton}
              <ArrowRight className="size-5" aria-hidden="true" />
            </a>
          </div>

          <Phone src={`${shotsDir}/phone`} alt={t.shotAlt} />
        </div>
      </div>
    </section>
  );
}

/** A phone on its side, the game on its screen (a picture of 2400×1080). */
function Phone({ src, alt }: { src: string; alt: string }) {
  return (
    <div className="mx-auto w-full max-w-[40rem] lg:[transform:perspective(1800px)_rotateY(-10deg)_rotateZ(-1.5deg)]">
      <div className="relative rounded-[1.6rem] bg-[#0b0d0c] p-[2.2%] shadow-[0_40px_80px_-24px_rgb(0_0_0/0.9),inset_0_0_0_1px_rgb(255_255_255/0.14),0_0_0_1px_rgb(0_0_0/0.6)] sm:rounded-[2.2rem]">
        {/* The front camera, on the left edge of a phone held this way */}
        <span className="absolute left-[1%] top-1/2 size-[1.1%] min-h-1.5 min-w-1.5 -translate-y-1/2 rounded-full bg-[#1d2321] ring-1 ring-white/10" />
        <div className="overflow-hidden rounded-[1rem] ring-1 ring-black sm:rounded-[1.5rem]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={`${src}-2400.webp`}
            srcSet={`${src}-1200.webp 1200w, ${src}-2400.webp 2400w`}
            sizes="(max-width: 1024px) 100vw, 640px"
            alt={alt}
            width={2400}
            height={1080}
            loading="lazy"
            decoding="async"
            className="block h-auto w-full"
          />
        </div>
      </div>
    </div>
  );
}
