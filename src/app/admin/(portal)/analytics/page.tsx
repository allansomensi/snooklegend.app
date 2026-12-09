"use client";

import {
  ArrowDownRight, ArrowUpRight, ChartColumn, ChevronDown, ChevronUp, Clock, Coins, Crown, Flame, Globe, Layers, LineChart as LineIcon, Lock, MonitorSmartphone,
  Package, ShoppingBag, Star, TrendingDown, TrendingUp, UserPlus, Wallet,
} from "lucide-react";
import Link from "@/admin/components/link";
import { useState } from "react";
import { RarityBadge, useItemWords } from "@/admin/components/items";
import { useLocale } from "@/admin/components/providers/locale";
import {
  AlertBox, Badge, Btn, Card, CardHead, Country, DataTable, Empty, Kpi, PageHead, PersonLink, Segmented, Tabs, TimeAgo, Updated,
} from "@/admin/components/ui/bits";
import { BarList, Donut, LineChart, StackChart } from "@/admin/components/ui/charts";
import { Loaded, updatedAt } from "@/admin/components/ui/loaded";
import { msg } from "@/admin/i18n";
import { useApi, useIsAdmin, useQueryParams } from "@/admin/lib/hooks";
import { healthTone, seriesKeys, seriesValue, sinkParts, topWithRest } from "@/admin/lib/ops";
import type { CoinAnalytics, SalesPeriod, Sellers, VipAnalytics, VipSource } from "@/admin/lib/types";
import { ActiveTab } from "./active";
import { CountriesTab } from "./countries";
import { HoursTab } from "./hours";
import { TabHead } from "./parts";
import { PlatformsTab } from "./platforms";
import "@/admin/styles/business.css";
import "@/admin/styles/ops.css";
import "@/admin/styles/analytics.css";

/** Where coins come from. */
const SOURCES: Record<string, string> = {
  games: msg("Games"), daily_bonus: msg("Daily bonus"), daily_challenge: msg("Daily challenge"), missions: msg("Missions"),
  tournament_prizes: msg("Tournament prizes"), rewards: msg("Leagues and levels"), staff: msg("The staff"), purchases: msg("Bought with money"),
  refunds: msg("Refunds"), other: msg("Other"), "*": msg("The rest"),
};
/** Where coins go. */
const SINKS: Record<string, string> = {
  shop: msg("Shop"), gifts: msg("Presents"), tournament_fees: msg("Tournament fees"), auctions: msg("Auctions"), name_changes: msg("Username changes"),
  staff: msg("Taken by the staff"), payment_refunds: msg("Payments refunded"), other: msg("Other"), "*": msg("The rest"),
};
const HEALTH: Record<string, [string, string]> = {
  healthy: [msg("Healthy"), msg("Coins made and spent are in balance (net under 3 % of the supply a week).")],
  watch: [msg("Under watch"), msg("More coins made than spent: 3 % to 7 % of the supply a week.")],
  inflating: [msg("Inflating"), msg("Far more coins made than spent: over 7 % of the supply a week. Prices lose their worth.")],
  deflating: [msg("Deflating"), msg("More coins spent than made: the supply shrinks over 2 % a week.")],
  unknown: [msg("Not known"), msg("No coins in wallets yet.")],
};
const VIA: Record<VipSource, string> = { stripe: msg("Card (Stripe)"), microsoft_store: "Microsoft Store", gift: msg("A friend's present"), staff: msg("The staff") };
const PALETTE = ["p1", "p2", "p3", "p4", "p5", "p6", "p7", "p8"];

export default function AnalyticsPage() {
  const { t } = useLocale();
  const admin = useIsAdmin();
  const { get, set } = useQueryParams();
  const tab = get("tab", "coins");
  return (
    <div className="geo-page">
      <PageHead title={t("Analytics")} sub={t("The coin economy, what sells, where players are, what they play on, who plays the most, when they play, VIP members")}>
        <Link className="btn" href="/admin/metrics"><ChartColumn className="icon" aria-hidden />{t("Metrics")}</Link>
      </PageHead>
      <Tabs
        current={tab}
        onChange={(id) => set({ tab: id === "coins" ? null : id })}
        items={[
          { id: "coins", label: t("Coins"), icon: Coins },
          { id: "sellers", label: t("Best and worst sellers"), icon: ShoppingBag },
          { id: "countries", label: t("Players by country"), icon: Globe },
          { id: "platforms", label: t("Platforms"), icon: MonitorSmartphone },
          { id: "active", label: t("Most active"), icon: Flame },
          { id: "hours", label: t("Peak hours"), icon: Clock },
          ...(admin ? [{ id: "vip", label: t("VIP members"), icon: Star }] : []),
        ]}
      />
      {tab === "sellers" ? (
        <SellersTab />
      ) : tab === "countries" ? (
        <CountriesTab />
      ) : tab === "platforms" ? (
        <PlatformsTab />
      ) : tab === "active" ? (
        <ActiveTab />
      ) : tab === "hours" ? (
        <HoursTab />
      ) : tab === "vip" ? (
        admin ? <VipTab /> : <Card><Empty icon={Lock} title={t("Visible to administrators only")} text={t("VIP members and their payments are shown to administrators.")} /></Card>
      ) : (
        <CoinsTab />
      )}
    </div>
  );
}

function useCoinWords() {
  const { t } = useLocale();
  const words = useItemWords();
  return {
    source: (k: string) => t(SOURCES[k] || k),
    sink: (k: string) => {
      const [kind, cat] = sinkParts(k);
      const base = t(SINKS[kind] || kind);
      return cat ? base + ": " + words.category(cat) : base;
    },
  };
}

// ------------------------------------------------------------------ coins

function CoinsTab() {
  const { t, tf, fmtNum, fmtPct, fmtDay, fmtDayLong } = useLocale();
  const { get, set } = useQueryParams();
  const days = Number(get("days", "30")) || 30;
  const q = useApi<CoinAnalytics>("/analytics/coins?days=" + days);
  const w = useCoinWords();
  return (
    <div className="stack">
      <TabHead title={t("The coin economy")} sub={t("Coins made and spent each day, and the coins in wallets")}>
        <Segmented<string> name={t("Days")} value={String(days)} onChange={(v) => set({ days: v === "30" ? null : v })}
          options={[["7", tf("{n} days", { n: 7 })], ["30", tf("{n} days", { n: 30 })], ["90", tf("{n} days", { n: 90 })], ["365", t("A year")]]} />
        {q.data ? <Updated at={updatedAt(q)} onRefresh={() => void q.refetch()} /> : null}
      </TabHead>
      <Loaded queries={[q]}>
        {(d) => {
          const src = topWithRest(seriesKeys(d.days, "by_source"), 6);
          const snk = topWithRest(seriesKeys(d.days, "by_sink"), 6);
          const labels = d.days.map((x) => fmtDay(x.day));
          const titles = d.days.map((x) => fmtDayLong(x.day));
          const created = d.days.reduce((a, x) => a + x.created, 0);
          const spent = d.days.reduce((a, x) => a + x.spent, 0);
          const [hName, hText] = HEALTH[d.health] || [d.health, ""];
          const every = Math.max(1, Math.ceil(d.days.length / 12));
          // A share in a few characters: "< 0.1 %" rather than "0 %" for a
          // sliver, "> 99.9 %" rather than "100 %" for nearly all.
          const share = (v: number, of: number) => {
            if (!(of > 0)) return fmtNum(v);
            const x = (v * 100) / of;
            const p = x > 0 && x < 0.1 ? "< " + fmtPct(0.1, 1) : x > 99.9 && x < 100 ? "> " + fmtPct(99.9, 1) : fmtPct(x, x < 10 || x > 99 ? 1 : 0);
            return fmtNum(v) + " · " + p;
          };
          const totals = (m: Record<string, number>, word: (k: string) => string, tone: string) =>
            Object.entries(m).sort((a, b) => b[1] - a[1]).map(([k, v]) => ({ key: k, label: <span className="ellipsis">{word(k)}</span>, value: v, tone }));
          const sumOf = (m: Record<string, number>) => Object.values(m).reduce((a, v) => a + v, 0);
          return (
            <>
              <AlertBox tone={(healthTone(d.health) || "info") as "success" | "warning" | "danger" | "info"} title={tf("The economy: {verdict}", { verdict: t(hName) })}
                text={t(hText) + " " + tf("Last 7 days: {net} coins net, {pct} of the supply.", { net: (d.net_7d > 0 ? "+" : "") + fmtNum(d.net_7d), pct: fmtPct(d.net_7d_percent, 2) })} />
              <div className="kpis cols-4">
                <Kpi label={t("Coins in wallets")} value={fmtNum(d.supply)} sub={tf("{n} wallets", { n: fmtNum(d.wallets) })} icon={Wallet} tone="accent"
                  spark={d.days.length > 1 ? d.days.map((x) => x.supply) : undefined} />
                <Kpi label={t("Coins made")} value={created ? "+" + fmtNum(created) : "0"} sub={tf("in {n} days", { n: days })} icon={TrendingUp} tone="success" />
                <Kpi label={t("Coins spent")} value={spent ? "−" + fmtNum(spent) : "0"} sub={tf("in {n} days", { n: days })} icon={TrendingDown} tone="danger" />
                <Kpi label={t("Net in 7 days")} value={(d.net_7d > 0 ? "+" : "") + fmtNum(d.net_7d)} sub={fmtPct(d.net_7d_percent, 2) + " " + t("of the supply")} icon={Coins}
                  tone={healthTone(d.health)} />
              </div>
              <Card>
                <CardHead title={t("Coins made and spent, day by day")} icon={ChartColumn}
                  sub={t("Made above the line by where they come from; spent below by where they go; the dashed line is the net")} />
                <div className="card-body">
                  {created || spent ? (
                    <StackChart labels={labels} titles={titles} every={every}
                      up={src.map((k, i) => ({ name: w.source(k), cls: PALETTE[i % 8], values: d.days.map((x) => seriesValue(x, "by_source", k, src)) }))}
                      down={snk.map((k, i) => ({ name: "− " + w.sink(k), cls: PALETTE[(i + 3) % 8], values: d.days.map((x) => seriesValue(x, "by_sink", k, snk)) }))}
                      line={{ name: t("Net"), values: d.days.map((x) => x.net) }} />
                  ) : (
                    <Empty icon={Coins} title={t("No coins moved in these days")} />
                  )}
                </div>
              </Card>
              <div className="grid-main-side geo-coins-grid">
                <Card>
                  <CardHead title={t("Coins in wallets")} sub={t("At the end of each day")} icon={LineIcon} />
                  <div className="card-body">
                    <LineChart labels={labels} titles={titles} every={every * 2} values={d.days.map((x) => x.supply)} name={t("Coins in wallets")} width={640} />
                  </div>
                </Card>
                <div className="stack">
                  <Card>
                    <CardHead title={t("Where coins come from")} sub={tf("{n} days", { n: days })} icon={ArrowUpRight} />
                    <div className="card-body geo-bl">
                      {Object.keys(d.totals.created).length ? (
                        <BarList rows={totals(d.totals.created, w.source, "success")} format={(v) => share(v, sumOf(d.totals.created))} />
                      ) : (
                        <Empty compact icon={Coins} title={t("None")} />
                      )}
                    </div>
                  </Card>
                  <Card>
                    <CardHead title={t("Where coins go")} sub={tf("{n} days", { n: days })} icon={ArrowDownRight} />
                    <div className="card-body geo-bl">
                      {Object.keys(d.totals.spent).length ? (
                        <BarList rows={totals(d.totals.spent, w.sink, "danger")} format={(v) => share(v, sumOf(d.totals.spent))} />
                      ) : (
                        <Empty compact icon={Coins} title={t("None")} />
                      )}
                    </div>
                  </Card>
                </div>
              </div>
            </>
          );
        }}
      </Loaded>
    </div>
  );
}

// ---------------------------------------------------------------- sellers

type Period = "days_7" | "days_30" | "all_time";
/** The items never sold shown before "Show all". */
const NEVER_FIRST = 12;

function SellersTab() {
  const { t, tf, tn, fmtNum } = useLocale();
  const { get, set } = useQueryParams();
  const words = useItemWords();
  const asked = get("period", "days_30") as Period;
  const period: Period = asked === "days_7" || asked === "all_time" ? asked : "days_30";
  const [allNever, setAllNever] = useState(false);
  const q = useApi<Sellers>("/analytics/sellers");
  return (
    <div className="stack">
      <TabHead title={t("What sells")} sub={t("The shop's items by the coins spent on them: the best, the worst and those never sold")}>
        <Segmented<Period> name={t("Period")} value={period} onChange={(v) => set({ period: v === "days_30" ? null : v })}
          options={[["days_7", tf("{n} days", { n: 7 })], ["days_30", tf("{n} days", { n: 30 })], ["all_time", t("All time")]]} />
        {q.data ? <Updated at={updatedAt(q)} onRefresh={() => void q.refetch()} /> : null}
      </TabHead>
      <Loaded queries={[q]}>
        {(d) => {
          const of = (s: Sellers["items"][number]): SalesPeriod => s[period] || { sales: 0, coins: 0, buyers: 0 };
          const sold = d.items.filter((i) => of(i).sales > 0).sort((a, b) => of(b).coins - of(a).coins);
          const best = sold.slice(0, 25);
          // The worst: sold at some time but the least in this period.
          const worst = d.items.filter((i) => i.price).sort((a, b) => of(a).sales - of(b).sales || of(a).coins - of(b).coins).slice(0, 15);
          const total = sold.reduce((a, i) => a + of(i).coins, 0);
          const forSale = d.items.filter((i) => i.price).length + d.never_sold.length;
          const top = sold[0];
          const cats = d.categories
            .map((c) => ({ key: c.category, label: words.category(c.category), value: period === "all_time" ? c.coins : c.coins_30d }))
            .filter((c) => c.value > 0)
            .sort((a, b) => b.value - a.value);
          const never = allNever ? d.never_sold : d.never_sold.slice(0, NEVER_FIRST);
          const item = (i: { code: string; name: string | null; category: string | null; rarity?: string | null }) => (
            <div className="geo-item">
              <b className={"ellipsis r-text r-" + (i.rarity || "")}>{i.name || i.code}</b>
              <span className="geo-item-sub">{words.category(i.category)} · <span className="mono">{i.code}</span></span>
            </div>
          );
          return (
            <>
              <div className="kpis cols-4">
                <Kpi label={t("Coins spent in the shop")} value={fmtNum(total)} sub={t("items bought and given")} icon={ShoppingBag} tone="warning" />
                <Kpi label={t("Items sold")} value={fmtNum(sold.length)} sub={tf("of {n} for sale", { n: fmtNum(forSale) })} icon={Package} tone="success" />
                <Kpi label={t("Best seller")} icon={Crown} tone={top ? "accent" : ""}
                  value={top ? <span className={"ellipsis geo-kpi-text r-text r-" + (top.rarity || "")}>{top.name || top.code}</span> : "—"}
                  sub={top ? tf("{n} coins · {sales}", { n: fmtNum(of(top).coins), sales: tn(of(top).sales, "{n} sale", "{n} sales") }) : t("Nothing sold in this period")} />
                <Kpi label={t("Never sold")} value={fmtNum(d.never_sold.length)} sub={t("for coins, not once")} icon={TrendingDown} tone={d.never_sold.length ? "danger" : ""} />
              </div>

              <Card>
                <CardHead title={t("Best sellers")} sub={t("By coins, items bought and given (reactions too)")} icon={TrendingUp}>
                  {best.length ? <span className="geo-count">{tf("Top {n}", { n: fmtNum(best.length) })}</span> : null}
                </CardHead>
                {best.length ? (
                  <DataTable lead={2} headers={["#", t("Item"), t("Rarity"), { label: t("Price"), cls: "num" }, { label: t("Sales"), cls: "num" },
                    { label: t("Coins"), cls: "num geo-on" }, { label: t("Buyers"), cls: "num" }, t("Last sold")]}>
                    {best.map((i, k) => {
                      const p = of(i);
                      return (
                        <tr key={i.code}>
                          <td className="faint num hide-xs">{k + 1}</td>
                          <td className="geo-item-cell">{item(i)}</td>
                          <td><RarityBadge rarity={i.rarity} /></td>
                          <td className="num">{i.price ? fmtNum(i.price) : "—"}</td>
                          <td className="num">{fmtNum(p.sales)}</td>
                          <td className="num geo-on">{fmtNum(p.coins)}</td>
                          <td className="num">{fmtNum(p.buyers)}</td>
                          <td className="nowrap">{i.last_sold_at ? <TimeAgo at={i.last_sold_at} /> : "—"}</td>
                        </tr>
                      );
                    })}
                  </DataTable>
                ) : (
                  <Empty icon={ShoppingBag} title={t("Nothing sold in this period")} text={t("Items bought or given for coins show up here, the most coins first.")} />
                )}
              </Card>

              {cats.length || worst.length ? (
              <div className="grid-2">
                <Card>
                  <CardHead title={t("By category")} sub={period === "all_time" ? t("Coins, all time") : t("Coins in 30 days")} icon={Layers} />
                  <div className="card-body">
                    {cats.length ? <BarList rows={cats} tone="info" /> : <Empty compact icon={Layers} title={t("Nothing sold in this period")} />}
                  </div>
                </Card>
                <Card>
                  <CardHead title={t("Worst sellers")} sub={t("Items for coins sold the least in this period")} icon={TrendingDown} />
                  {worst.length ? (
                    <DataTable headers={[t("Item"), { label: t("Price"), cls: "num" }, { label: t("Sales"), cls: "num" }, t("Last sold")]}>
                      {worst.map((i) => (
                        <tr key={i.code}>
                          <td className="geo-item-cell">{item(i)}</td>
                          <td className="num">{i.price ? fmtNum(i.price) : "—"}</td>
                          <td className="num">{of(i).sales ? fmtNum(of(i).sales) : <span className="faint">0</span>}</td>
                          <td className="nowrap">{i.last_sold_at ? <TimeAgo at={i.last_sold_at} /> : <span className="faint">{t("Never")}</span>}</td>
                        </tr>
                      ))}
                    </DataTable>
                  ) : (
                    <Empty compact icon={ShoppingBag} title={t("Nothing sold in this period")} />
                  )}
                </Card>
              </div>
              ) : null}

              <Card>
                <CardHead title={t("Never sold")} sub={t("Items for coins nobody bought nor gave")} icon={Package}>
                  <span className="geo-count">{tn(d.never_sold.length, "{n} item", "{n} items")}</span>
                </CardHead>
                {d.never_sold.length ? (
                  <div className="card-body">
                    <div className="geo-tiles">
                      {never.map((i) => (
                        <div key={i.code} className="geo-tile">
                          {item({ ...i, rarity: null })}
                          <span className="geo-tile-price">{i.price ? tn(i.price, "{n} coin", "{n} coins") : "—"}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : (
                  <Empty icon={Crown} title={t("Everything sold at least once")} />
                )}
                {d.never_sold.length > NEVER_FIRST ? (
                  <div className="card-foot geo-foot">
                    <Btn kind="sm ghost" icon={allNever ? ChevronUp : ChevronDown} onClick={() => setAllNever(!allNever)}
                      label={allNever ? t("Show fewer") : tf("Show all {n}", { n: fmtNum(d.never_sold.length) })} />
                  </div>
                ) : null}
              </Card>
            </>
          );
        }}
      </Loaded>
    </div>
  );
}

// -------------------------------------------------------------------- vip

function VipTab() {
  const { t, tf, fmtNum, fmtDateOnly } = useLocale();
  const q = useApi<VipAnalytics>("/analytics/vip");
  return (
    <div className="stack">
      <TabHead title={t("VIP members")} sub={t("Who is VIP now, how they pay and who lapsed")}>
        {q.data ? <Updated at={updatedAt(q)} onRefresh={() => void q.refetch()} /> : null}
      </TabHead>
      <Loaded queries={[q]}>
        {(d) => {
          const sources = (Object.entries(d.by_source) as [VipSource, number][]).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]);
          return (
            <>
              <div className="kpis cols-4">
                <Kpi label={t("VIP now")} value={fmtNum(d.active)} icon={Star} tone="accent"
                  sub={tf("{n} with a subscription", { n: fmtNum(d.members.filter((m) => m.subscriber).length) })} />
                <Kpi label={t("Renewed this month")} value={fmtNum(d.renewed_this_month)} icon={TrendingUp} tone="info" />
                <Kpi label={t("New this month")} value={fmtNum(d.new_this_month)} icon={UserPlus} tone="success" />
                <Kpi label={t("Lapsed in 90 days")} value={fmtNum(d.lapsed_90d)} sub={t("a cancelled subscription shows once its month ends")} icon={TrendingDown}
                  tone={d.lapsed_90d ? "danger" : ""} />
              </div>
              <Card>
                <CardHead title={t("Members")} sub={t("VIP now, the period ending soonest first")} icon={Star} />
                {d.members.length ? (
                  <DataTable headers={[t("Player"), t("Profile country"), t("How"), t("Since"), t("Last payment"), t("Period ends"), { label: t("Months"), cls: "num" }]}>
                    {[...d.members].sort((a, b) => a.until - b.until).map((m) => (
                      <tr key={m.username}>
                        <td><span className="person-name"><PersonLink name={m.username} />{m.subscriber ? <Badge kind="success">{t("Subscriber")}</Badge> : null}</span></td>
                        <td>{m.country ? <Country code={m.country} /> : <span className="faint">{t("Not given")}</span>}</td>
                        <td className="nowrap">{t(VIA[m.source] || m.source)}</td>
                        <td className="nowrap">{m.since ? fmtDateOnly(m.since) : <span className="faint">—</span>}</td>
                        <td className="nowrap">{m.last_payment ? fmtDateOnly(m.last_payment) : <span className="faint">—</span>}</td>
                        <td className="nowrap">
                          <div className="geo-when">
                            <span>{fmtDateOnly(m.until)}</span>
                            <span className="faint"><TimeAgo at={m.until} /></span>
                          </div>
                        </td>
                        <td className="num">{fmtNum(m.months)}</td>
                      </tr>
                    ))}
                  </DataTable>
                ) : (
                  <Empty icon={Star} title={t("No VIP member now")} />
                )}
              </Card>
              <div className="grid-2">
                <Card>
                  <CardHead title={t("How they pay")} sub={t("VIP members now")} icon={Wallet} />
                  <div className="card-body">
                    {sources.length ? (
                      <Donut parts={sources.map(([k, v]) => ({ key: k, label: t(VIA[k] || k), value: v }))} totalLabel={t("members")} />
                    ) : (
                      <Empty compact icon={Wallet} title={t("No VIP member now")} />
                    )}
                  </div>
                </Card>
                <Card>
                  <CardHead title={t("Lapsed")} sub={t("In the last 90 days")} icon={TrendingDown} />
                  {d.lapsed.length ? (
                    <div className="mini-list">
                      {d.lapsed.map((m) => (
                        <div key={m.username} className="mi">
                          <div className="mi-main"><PersonLink name={m.username} /><span className="mi-sub">{t(VIA[m.source] || m.source)} · {fmtNum(m.months)} {t("Months").toLowerCase()}</span></div>
                          <span className="mi-side"><TimeAgo at={m.ended_at} /></span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <Empty compact icon={Star} title={t("Nobody lapsed")} text={t("Members whose period ended in the last 90 days show up here.")} />
                  )}
                </Card>
              </div>
            </>
          );
        }}
      </Loaded>
    </div>
  );
}
