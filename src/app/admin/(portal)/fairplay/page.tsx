"use client";

import { CircleCheck, Crosshair, Film, Scale, Sigma, Target, Users } from "lucide-react";
import Link from "@/admin/components/link";
import { useRouter } from "@/admin/lib/navigation";
import { useLocale } from "@/admin/components/providers/locale";
import { Badge, Card, CardHead, DataTable, Empty, Kpi, PageHead, PersonLink, Updated, clickable, playerHref } from "@/admin/components/ui/bits";
import { Loaded, updatedAt } from "@/admin/components/ui/loaded";
import { useApi } from "@/admin/lib/hooks";
import type { FairPlay } from "@/admin/lib/types";
import "@/admin/styles/moderation.css";

export default function FairPlayPage() {
  const { t, tf, tn, fmtNum, fmtPct, lang } = useLocale();
  const router = useRouter();
  const q = useApi<FairPlay>("/aim");
  // How far above the tier, with the language's decimal sign ("+5,6σ").
  const one = new Intl.NumberFormat(lang, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const sigma = (z: number) => "+" + one.format(z) + "σ";
  return (
    <Loaded queries={[q]}>
      {(d) => {
        const top = d.flagged.reduce<FairPlay["flagged"][number] | null>((a, r) => (!a || r.z > a.z ? r : a), null);
        return (
          <div>
            <PageHead title={t("Fair play")} sub={t("Players who make far more hard shots than their tier")}>
              <Updated at={updatedAt(q)} onRefresh={() => void q.refetch()} />
            </PageHead>

            {/* What the signal is, and what it is not, before any name. */}
            <Card className="mod-signal">
              <div className="mod-signal-step">
                <span className="mod-signal-icon" aria-hidden><Crosshair className="icon" /></span>
                <div>
                  <b>{t("Hard shots")}</b>
                  <span>{t("Cuts of 45° or more over 1.5 m, under either of the rules.")}</span>
                </div>
              </div>
              <div className="mod-signal-step">
                <span className="mod-signal-icon" aria-hidden><Users className="icon" /></span>
                <div>
                  <b>{t("Compared within the tier")}</b>
                  <span>{tf("Players with {n} or more hard shots, each against the players of their tier (by the higher of their two ratings).", { n: fmtNum(d.min_attempts) })}</span>
                </div>
              </div>
              <div className="mod-signal-step calm">
                <span className="mod-signal-icon" aria-hidden><Scale className="icon" /></span>
                <div>
                  <b>{t("A reason to look, not a verdict")}</b>
                  <span>{t("Nobody is punished by this list: open the player, watch their games, and decide.")}</span>
                </div>
              </div>
            </Card>

            <div className="kpis cols-3 mod-kpis section">
              <Kpi label={t("Players compared")} value={fmtNum(d.players)} icon={Users} sub={tf("With {n} or more hard shots", { n: fmtNum(d.min_attempts) })} />
              <Kpi label={t("Standing out")} value={fmtNum(d.flagged.length)} icon={Target} tone={d.flagged.length ? "warning" : "success"}
                sub={d.players ? tf("{pct} of the players compared", { pct: fmtPct((d.flagged.length / d.players) * 100, 1) }) : null} />
              <Kpi label={t("Furthest from their tier")} value={top ? sigma(top.z) : "—"} icon={Sigma} tone={top && top.z >= 5 ? "danger" : ""}
                sub={top ? top.username : t("Nobody stands out")} href={top ? playerHref(top.username) : undefined} />
            </div>

            <div className="section">
              <Card>
                <CardHead title={t("To review")} sub={d.flagged.length ? t("The furthest above their tier first") : null} icon={Target} />
                {d.flagged.length ? (
                  <>
                    <DataTable
                      headers={[t("Player"), { label: t("Higher rating"), cls: "num" }, { label: t("Hard shots made"), cls: "num" }, { label: t("Rate"), text: t("Rate") },
                        { label: t("Tier average"), cls: "num" }, { label: t("Above the tier"), cls: "num" }, ""]}
                    >
                      {d.flagged.map((r) => (
                        <tr key={r.username} className="click" {...clickable(() => router.push(playerHref(r.username)))}>
                          <td><PersonLink name={r.username} /></td>
                          <td className="num">{fmtNum(r.rating)}<div className="faint">{t(r.tier)}</div></td>
                          <td className="num">{tf("{made} of {attempts}", { made: fmtNum(r.made), attempts: fmtNum(r.attempts) })}</td>
                          <td>
                            <div className="mod-rate" title={tf("{rate} made; their tier's average: {mean}", { rate: fmtPct(r.rate * 100, 0), mean: fmtPct(r.tier_mean * 100, 0) })}>
                              <b className="num">{fmtPct(r.rate * 100, 0)}</b>
                              <span className="mod-rate-bar" aria-hidden>
                                <i className={r.z >= 5 ? "danger" : "warning"} style={{ width: Math.min(100, r.rate * 100) + "%" }} />
                                <span className="mod-rate-mean" style={{ left: Math.min(100, r.tier_mean * 100) + "%" }} />
                              </span>
                            </div>
                          </td>
                          <td className="num">{fmtPct(r.tier_mean * 100, 0)}<div className="faint">{tn(r.tier_players, "{n} player", "{n} players")}</div></td>
                          <td className="num"><Badge kind={r.z >= 5 ? "danger" : "warning"}>{sigma(r.z)}</Badge></td>
                          <td className="actions-cell">
                            <Link className="btn sm" href={playerHref(r.username, "games")} onClick={(e) => e.stopPropagation()}>
                              <Film className="icon" aria-hidden />
                              {t("Their games")}
                            </Link>
                          </td>
                        </tr>
                      ))}
                    </DataTable>
                    <div className="card-foot mod-signal-foot">
                      <span className="mod-rate-key"><i aria-hidden className="bar" />{t("Rate")}</span>
                      <span className="mod-rate-key"><i aria-hidden className="mean" />{t("Tier average")}</span>
                      <span className="grow">
                        {t("σ: how many standard deviations (the tier's usual spread) the player is above their tier's average. Listed: above the tier's 99th percentile (3σ in a tier of under 100 players), with 45% or more made.")}
                      </span>
                    </div>
                  </>
                ) : (
                  <Empty icon={CircleCheck} title={t("Nobody stands out")}
                    text={d.players ? t("No player's hard shots are out of line with their tier.") : tf("Nobody has {n} hard shots yet: players are compared once they have.", { n: fmtNum(d.min_attempts) })} />
                )}
              </Card>
            </div>
          </div>
        );
      }}
    </Loaded>
  );
}
