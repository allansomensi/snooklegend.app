"use client";

import { ArrowDownRight, ArrowUpRight, ChartColumn, Coins, CreditCard, FlaskConical, Lock, Search, ShoppingBag, Star, Wallet } from "lucide-react";
import Link from "@/admin/components/link";
import { useMemo, useState } from "react";
import { RarityBadge } from "@/admin/components/items";
import { useShortDate } from "@/admin/components/ops/schedule";
import { CATEGORY, usePlayerActions } from "@/admin/components/player-dialogs";
import { useLocale } from "@/admin/components/providers/locale";
import { AlertBox, Badge, Btn, Card, CardHead, DataTable, Empty, Kpi, PageHead, PersonLink, Segmented, Tabs, Updated } from "@/admin/components/ui/bits";
import { BarList } from "@/admin/components/ui/charts";
import { Loaded, updatedAt } from "@/admin/components/ui/loaded";
import { msg } from "@/admin/i18n";
import { useApi, useIsAdmin, useQueryParams } from "@/admin/lib/hooks";
import type { CatalogItem, Economy, Metrics, Payment } from "@/admin/lib/types";
import "@/admin/styles/ops.css";

/** How an item is had: its name and colour. */
const HOW: Record<string, [string, string]> = {
  coins: [msg("Coins"), "accent"],
  free: [msg("Free"), ""],
  achievement: [msg("Achievement"), "info"],
  vip: [msg("VIP"), "warning"],
  pack: [msg("Welcome pack"), "success"],
  earned: [msg("Only won"), "danger"],
};

/** Where coins come from and go, by the ledger's kind. */
const FLOW: Record<string, string> = {
  buy: msg("Bought in the shop"), gift: msg("Gifts to friends"), daily: msg("Daily bonus and challenge"), game: msg("Games played"),
  league: msg("Leagues reached"), level: msg("Levels reached"), staff: msg("Given by the staff"), refund: msg("Refunds"),
  tournament: msg("Tournament entries"), prize: msg("Tournament prizes"), mission: msg("Missions"), pack: msg("Coin packs bought"),
  welcome: msg("Welcome pack"), vip: msg("VIP"), auction: msg("Auctions"), other: msg("Other"),
};

export default function EconomyPage() {
  const economy = useApi<Economy>("/economy");
  const metrics = useApi<Metrics>("/metrics");
  return <Loaded queries={[economy, metrics]}>{(e, m) => <EconomyView e={e} m={m} at={updatedAt(economy, metrics)} onRefresh={() => { void economy.refetch(); void metrics.refetch(); }} />}</Loaded>;
}

function EconomyView({ e, m, at, onRefresh }: { e: Economy; m: Metrics; at: number; onRefresh: () => void }) {
  const { t, tf, tn, fmtNum, money } = useLocale();
  const { get, set } = useQueryParams();
  const tab = get("tab", "coins");
  const eco = e.economy;
  const revenue = (m.metrics.revenue || []).filter((r) => r[0] !== "msstore");
  const ms = (m.metrics.revenue || []).find((r) => r[0] === "msstore");
  const credited = eco.flows.reduce((a, f) => a + f.credited, 0);
  const debited = eco.flows.reduce((a, f) => a + f.debited, 0);
  const net = credited - debited;
  const [main, ...others] = [...revenue].sort((a, b) => b[1] - a[1]);
  // Card payments (the Microsoft Store's are counted on their own).
  const paid = revenue.reduce((a, r) => a + r[2], 0);
  const tests = e.payments.filter((p) => p.test).length;

  return (
    <div>
      <PageHead title={t("Economy")} sub={t("Coins, VIP, payments and the shop")}>
        <Updated at={at} onRefresh={onRefresh} />
        <Link className="btn" href="/admin/metrics"><ChartColumn className="icon" aria-hidden />{t("Metrics")}</Link>
      </PageHead>
      <div className="kpis cols-4">
        <Kpi label={t("Coins in wallets")} value={fmtNum(eco.coins_total)} sub={tn(eco.wallets, "{n} wallet with coins", "{n} wallets with coins")} icon={Wallet} tone="warning" />
        <Kpi label={t("Coins in 30 days")} value={(net > 0 ? "+" : net < 0 ? "−" : "") + fmtNum(Math.abs(net))}
          sub={tf("+{given} given · −{spent} spent", { given: fmtNum(credited), spent: fmtNum(debited) })} icon={Coins} tone={net > 0 ? "success" : net < 0 ? "danger" : ""} />
        <Kpi label={t("VIP members")} value={fmtNum(eco.vip_now)} sub={t("with VIP now")} icon={Star} tone="success" />
        <Kpi label={t("Revenue in 30 days")} value={main ? money(main[1], main[0]) : "—"} icon={CreditCard} tone="info"
          sub={main ? [tn(paid, "{n} payment", "{n} payments"), ...others.filter((r) => r[1] > 0).map((r) => money(r[1], r[0])), ms ? tf("{n} on the Microsoft Store", { n: fmtNum(ms[2]) }) : null].filter(Boolean).join(" · ")
            : ms ? tf("{n} on the Microsoft Store", { n: fmtNum(ms[2]) }) : t("no payments")} />
      </div>
      {!e.stripe ? (
        <div className="section">
          <AlertBox tone="info" title={t("Card payments are off")} text={t("Stripe is not configured on this server.")} />
        </div>
      ) : null}
      <div className="section">
        <Tabs
          current={tab}
          onChange={(id) => set({ tab: id === "coins" ? null : id })}
          items={[
            { id: "coins", label: t("Coins"), icon: Coins },
            { id: "payments", label: t("Payments"), icon: CreditCard, count: e.private_hidden ? null : e.payments.length },
            { id: "catalog", label: t("The shop's catalogue"), icon: ShoppingBag, count: e.catalog.length },
          ]}
        />
        {tab === "payments" ? <PaymentsTab e={e} tests={tests} /> : tab === "catalog" ? <CatalogTab catalog={e.catalog} /> : (
          <div className="grid-main-side">
            <Card>
              <CardHead title={t("Where coins went in the last 30 days")} sub={t("By kind of reason")} icon={Coins} />
              {eco.flows.length ? <Flows flows={eco.flows} /> : <Empty icon={Coins} title={t("No coins moved")} compact />}
            </Card>
            <Card>
              <CardHead title={t("Largest balances")} sub={tf("{n} coins in all", { n: fmtNum(eco.coins_total) })} icon={Wallet} />
              {eco.richest.length ? (
                <div className="card-body">
                  <BarList rows={eco.richest.map(([n, c]) => ({ key: n, label: <PersonLink name={n} />, value: c }))} />
                </div>
              ) : (
                <Empty icon={Coins} title={t("No coins anywhere")} compact />
              )}
            </Card>
          </div>
        )}
      </div>
    </div>
  );
}

/** Coins given and taken, by reason: a bar each way. */
function Flows({ flows }: { flows: Economy["economy"]["flows"] }) {
  const { t, fmtNum } = useLocale();
  const max = Math.max(1, ...flows.map((f) => Math.max(f.credited, f.debited)));
  const sorted = [...flows].sort((a, b) => b.credited + b.debited - (a.credited + a.debited));
  return (
    <DataTable headers={[t("Reason"), { label: t("Given"), cls: "num" }, { label: t("Taken"), cls: "num" }, { label: t("Entries"), cls: "num" }]}>
      {sorted.map((f) => (
        <tr key={f.kind}>
          <td>
            <span className="ops-past-text">
              <b>{t(FLOW[f.kind] || f.kind)}</b>
              <span className="faint mono">{f.kind}</span>
            </span>
          </td>
          <td className="num ops-flow-cell">
            {f.credited ? (
              <span className="ops-flow in">
                <span className="ops-flow-v"><ArrowUpRight className="icon" aria-hidden />{fmtNum(f.credited)}</span>
                <span className="ops-flow-track" aria-hidden><i style={{ width: (f.credited * 100) / max + "%" }} /></span>
              </span>
            ) : <span className="faint">—</span>}
          </td>
          <td className="num ops-flow-cell">
            {f.debited ? (
              <span className="ops-flow out">
                <span className="ops-flow-v"><ArrowDownRight className="icon" aria-hidden />{fmtNum(f.debited)}</span>
                <span className="ops-flow-track" aria-hidden><i style={{ width: (f.debited * 100) / max + "%" }} /></span>
              </span>
            ) : <span className="faint">—</span>}
          </td>
          <td className="num">{fmtNum(f.entries)}</td>
        </tr>
      ))}
    </DataTable>
  );
}

function PaymentsTab({ e, tests }: { e: Economy; tests: number }) {
  const { t, tn, fmtNum, fmtDate, money } = useLocale();
  const short = useShortDate();
  const admin = useIsAdmin();
  const actions = usePlayerActions();
  const [show, setShow] = useState<"all" | "real" | "test">("all");
  if (e.private_hidden) {
    return <Card><Empty icon={Lock} title={t("Visible to administrators only")} text={t("Payments hold players' money.")} /></Card>;
  }
  const list = e.payments.filter((p) => (show === "all" ? true : show === "test" ? p.test : !p.test));
  return (
    <div className="stack">
      <div className="toolbar ops-toolbar">
        <Segmented<"all" | "real" | "test"> name={t("Show")} value={show} onChange={setShow}
          options={[["all", t("All payments"), e.payments.length], ["real", t("Real"), e.payments.length - tests], ["test", t("Test"), tests]]} />
        <span className="hint">{t("Test payments don't count as revenue; refunded ones are marked.")}</span>
      </div>
      <Card>
        {list.length ? (
          <DataTable lead={2} headers={[t("When"), t("Player"), t("What"), { label: t("Coins"), cls: "num" }, { label: t("Amount"), cls: "num" }, t("Status"), ""]}>
            {list.map((p: Payment) => (
              <tr key={p.id} className={p.test ? "ops-test-row" : p.refunded ? "ops-row-refunded" : ""}>
                <td className="nowrap"><span className="num" title={fmtDate(p.at)}>{short(p.at)}</span></td>
                <td><PersonLink name={p.payer} /></td>
                <td>{p.kind === "vip" ? <Badge kind="warning" icon={Star}>VIP</Badge> : <Badge kind="accent" icon={Coins}>{t("Coins")}</Badge>}</td>
                <td className="num">{p.coins ? fmtNum(p.coins) : <span className="faint">—</span>}</td>
                <td className="num"><span className="ops-amount">{money(p.amount, p.currency)}</span></td>
                <td>
                  <span className="badges">
                    {p.refunded ? <Badge kind="danger">{t("Refunded")}</Badge> : <Badge kind="success">{t("Paid")}</Badge>}
                    {p.test ? <Badge kind="warning" icon={FlaskConical}>{t("Test")}</Badge> : null}
                  </span>
                </td>
                <td className="actions-cell">
                  {admin ? <Btn label={p.test ? t("Mark as real") : t("Mark as test")} kind="sm ghost" icon={FlaskConical} onClick={() => void actions.markPayment(p)} /> : null}
                </td>
              </tr>
            ))}
          </DataTable>
        ) : (
          <Empty icon={CreditCard} title={e.payments.length ? t("No payment matches") : t("No payments yet")}
            text={e.payments.length ? null : t("Card payments and VIP subscriptions show here as they come.")} compact />
        )}
        {list.length ? <div className="pager"><span>{tn(list.length, "{n} payment", "{n} payments")}</span><span className="faint">{t("The latest payments")}</span></div> : null}
      </Card>
    </div>
  );
}

const PAGE = 40;

function CatalogTab({ catalog }: { catalog: CatalogItem[] }) {
  const { t, tf, fmtNum } = useLocale();
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("");
  const [how, setHow] = useState("");
  const [shown, setShown] = useState(PAGE);
  const cats = useMemo(() => [...new Set(catalog.map((i) => i.category))], [catalog]);
  const s = q.trim().toLowerCase();
  const all = catalog.filter((i) => (!s || i.name.toLowerCase().includes(s) || i.code.includes(s)) && (!cat || i.category === cat) && (!how || i.how === how));
  const items = all.slice(0, shown);
  const filter = <T,>(f: (v: T) => void) => (v: T) => {
    f(v);
    setShown(PAGE);
  };
  return (
    <div className="stack">
      <div className="toolbar ops-toolbar">
        <span className="ops-search">
          <Search className="icon" aria-hidden />
          <input className="input" type="search" placeholder={t("Item name or code")} aria-label={t("Search items")} value={q} onChange={(e) => filter(setQ)(e.target.value)} />
        </span>
        <select className="select" aria-label={t("Category")} value={cat} onChange={(e) => filter(setCat)(e.target.value)}>
          <option value="">{t("Every category")}</option>
          {cats.map((c) => <option key={c} value={c}>{t(CATEGORY[c] || c)}</option>)}
        </select>
        <select className="select" aria-label={t("How it is had")} value={how} onChange={(e) => filter(setHow)(e.target.value)}>
          <option value="">{t("Any way")}</option>
          {Object.entries(HOW).map(([v, [l]]) => <option key={v} value={v}>{t(l)}</option>)}
        </select>
        <span className="hint ops-toolbar-end">{tf("{n} of {total}", { n: fmtNum(all.length), total: fmtNum(catalog.length) })}</span>
      </div>
      <Card>
        {items.length ? (
          <>
            <DataTable headers={[t("Item"), t("Category"), t("Rarity"), t("How it is had"), { label: t("Price"), cls: "num" }]}>
              {items.map((i) => {
                const [label, tone] = HOW[i.how] || [i.how, ""];
                return (
                  <tr key={i.code}>
                    <td>
                      <span className="ops-cat-item">
                        <span className={"rdot r-" + (i.rarity || "none")} aria-hidden />
                        <span className="ops-past-text">
                          <b>{i.name}</b>
                          <span className="faint mono">{i.code}</span>
                        </span>
                      </span>
                    </td>
                    <td>{t(CATEGORY[i.category] || i.category)}</td>
                    <td>{i.rarity ? <RarityBadge rarity={i.rarity} /> : <span className="faint">—</span>}</td>
                    <td>
                      <span className="badges">
                        <Badge kind={tone}>{t(label)}</Badge>
                        {i.achievement ? <span className="faint mono">{i.achievement}</span> : null}
                      </span>
                    </td>
                    <td className="num">{i.coins ? <span className="ops-price"><Coins className="icon" aria-hidden />{fmtNum(i.coins)}</span> : <span className="faint">—</span>}</td>
                  </tr>
                );
              })}
            </DataTable>
            {all.length > items.length ? (
              <div className="pager">
                <span>{tf("{from}–{to} of {total}", { from: 1, to: fmtNum(items.length), total: fmtNum(all.length) })}</span>
                <Btn label={tf("Show all {n}", { n: fmtNum(all.length) })} kind="sm" onClick={() => setShown(Infinity)} />
              </div>
            ) : null}
          </>
        ) : (
          <Empty icon={Search} title={t("No item matches")} text={t("Try another name, category or way.")} compact />
        )}
      </Card>
    </div>
  );
}
