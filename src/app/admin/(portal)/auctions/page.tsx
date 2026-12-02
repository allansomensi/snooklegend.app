"use client";

import { CalendarClock, CalendarDays, Coins, Eye, Gavel, History, X } from "lucide-react";
import { useId, useState } from "react";
import { fromLocalInput, toLocalInput } from "@/admin/components/events/event-words";
import { ItemLabel, ItemPicker, RarityBadge } from "@/admin/components/items";
import { EmptyCard, OpsIcon, RangeFields, ScheduleCard, Section, StatusBadge, minuteNow, useShortDate } from "@/admin/components/ops/schedule";
import { useRefresh } from "@/admin/components/providers";
import { useDialogs } from "@/admin/components/providers/dialogs";
import { useLocale } from "@/admin/components/providers/locale";
import { useToasts } from "@/admin/components/providers/toasts";
import { AlertBox, Btn, Card, DataTable, Kpi, PageHead, PersonLink, Spinner, TimeAgo, Updated, useBusy } from "@/admin/components/ui/bits";
import { Loaded, updatedAt } from "@/admin/components/ui/loaded";
import { Modal } from "@/admin/components/ui/modal";
import { api, seg } from "@/admin/lib/api";
import { useApi, useIsAdmin } from "@/admin/lib/hooks";
import type { Auction, Auctions } from "@/admin/lib/types";
import "@/admin/styles/ops.css";

export default function AuctionsPage() {
  const { t, tf, tn, fmtNum, ago } = useLocale();
  const short = useShortDate();
  const admin = useIsAdmin();
  const dialogs = useDialogs();
  const q = useApi<Auctions>("/auctions", { refetchInterval: 15000 });
  return (
    <Loaded queries={[q]}>
      {(d) => {
        const open = d.auctions.filter((a) => a.state === "open").sort((a, b) => a.ends_at - b.ends_at);
        const coming = d.auctions.filter((a) => a.state === "coming").sort((a, b) => a.starts_at - b.starts_at);
        const past = d.auctions.filter((a) => a.state === "ended" || a.state === "cancelled");
        const held = open.reduce((s, a) => s + (a.leader ? a.bid : 0), 0);
        const sold = past.filter((a) => a.state === "ended" && a.leader).reduce((s, a) => s + a.bid, 0);
        const rarity = new Map(d.items.map((i) => [i.code, i.rarity]));
        const card = (a: Auction) => <AuctionCard key={a.id} a={a} now={d.now} rarity={rarity.get(a.code)} />;
        const scheduleBtn = admin ? <Btn label={t("Schedule an auction")} kind="primary" icon={Gavel} onClick={() => dialogs.open((close) => <AuctionDialog d={d} onClose={close} />)} /> : null;
        const snipe = tn(Math.round(d.limits.snipe_window_secs / 60), "{n} minute", "{n} minutes");
        return (
          <div>
            <PageHead title={t("Auctions")} sub={tf("Rare items to the highest bid · a bid in the last {n} adds as much to the end", { n: snipe })}>
              <Updated at={updatedAt(q)} onRefresh={() => void q.refetch()} />
              {scheduleBtn}
            </PageHead>
            {admin ? null : (
              <div className="ops-lead">
                <AlertBox tone="info" title={t("Only administrators open auctions")} text={t("The coins of the winning bid leave the economy.")} />
              </div>
            )}
            <div className="kpis cols-4">
              <Kpi label={t("Open now")} value={fmtNum(open.length)} sub={open.length ? tf("the next ends {when}", { when: ago(open[0].ends_at) }) : t("none")} icon={Gavel} tone={open.length ? "success" : ""} />
              <Kpi label={t("Coins held in bids")} value={fmtNum(held)} sub={t("given back to whoever is outbid")} icon={Coins} tone={held ? "warning" : ""} />
              <Kpi label={t("Coming up")} value={fmtNum(coming.length)} sub={coming.length ? tf("the next {when}", { when: ago(coming[0].starts_at) }) : t("nothing scheduled")}
                icon={CalendarDays} tone={coming.length ? "info" : ""} href="/admin/calendar" />
              <Kpi label={t("Won at auction")} value={fmtNum(sold)} sub={t("coins out of the economy (the latest 100)")} icon={Coins} />
            </div>
            <Section title={t("Open now")} count={open.length}
              empty={<EmptyCard icon={Gavel} title={t("No auction is open")} text={t("Players bid on the items put up here, in the game's Auctions.")} />}>
              {open.map(card)}
            </Section>
            <Section title={t("Coming up")} count={coming.length}
              empty={<EmptyCard icon={CalendarClock} title={t("Nothing scheduled")} text={admin ? t("Put a rare item up, now or later: players see it coming.") : null} action={scheduleBtn} />}>
              {coming.map(card)}
            </Section>
            {past.length ? (
              <Section title={t("Past")} count={past.length} sub={t("The latest 100")} empty={null}>
                {[
                  <Card key="past">
                    <DataTable headers={[t("Item"), t("Ended"), { label: t("Bids"), cls: "num" }, { label: t("Winning bid"), cls: "num" }, t("Winner"), t("Status")]}>
                      {past.map((a) => (
                        <tr key={a.id} className={a.state === "cancelled" ? "ops-row-off" : ""}>
                          <td>
                            <span className="ops-past-title">
                              <OpsIcon icon={Gavel} tone={a.state === "ended" && a.leader ? "violet" : ""} size="sm" />
                              <span className="ops-past-text">
                                <ItemLabel code={a.code} name={a.name} rarity={rarity.get(a.code)} />
                              </span>
                            </span>
                          </td>
                          <td className="nowrap"><span title={short(a.cancelled_at || a.ends_at)}><TimeAgo at={a.cancelled_at || a.ends_at} /></span></td>
                          <td className="num">{fmtNum(a.bids)}</td>
                          <td className="num">{a.leader && a.state === "ended" ? <b>{fmtNum(a.bid)}</b> : <span className="faint">—</span>}</td>
                          <td>{a.leader && a.state === "ended" ? <PersonLink name={a.leader} /> : <span className="faint">{a.state === "ended" ? t("no bid") : "—"}</span>}</td>
                          <td><StatusBadge status={a.state} /></td>
                        </tr>
                      ))}
                    </DataTable>
                  </Card>,
                ]}
              </Section>
            ) : (
              <p className="hint ops-foot-note"><History className="icon" aria-hidden />{t("Auctions that ended or were called off are listed here.")}</p>
            )}
          </div>
        );
      }}
    </Loaded>
  );
}

function AuctionCard({ a, now, rarity }: { a: Auction; now: number; rarity?: string }) {
  const { t, tf, tn, fmtNum } = useLocale();
  const admin = useIsAdmin();
  const dialogs = useDialogs();
  const { attempt } = useToasts();
  const refresh = useRefresh();
  const [busy, run] = useBusy();
  const [all, setAll] = useState(false);
  const cancel = async () => {
    const ok = await dialogs.confirm({
      title: tf("Call off the auction of {item}?", { item: a.name || a.code }),
      text: a.leader
        ? tf("{name} gets their {n} coins back; nobody gets the item. The bidders see it was called off.", { name: a.leader, n: fmtNum(a.bid) })
        : t("Nobody has bid yet; nobody gets the item."),
      confirm: t("Call off the auction"),
    });
    if (ok && (await run(() => attempt(() => api("/auctions/" + seg(a.id) + "/cancel", { method: "POST" }), t("Auction called off."))))) void refresh();
  };
  const next = a.leader ? a.bid + a.min_increment : a.min_bid;
  const bids = all ? a.latest_bids : a.latest_bids.slice(0, 3);
  // Bidders, from the latest bids (the server sends 20): "at least" when more were made.
  const bidders = new Set(a.latest_bids.map((b) => b.username)).size;
  return (
    <ScheduleCard icon={Gavel} tone={a.state === "open" ? "violet" : "info"} progressTone="violet"
      title={<span className="ops-auction-title"><ItemLabel code={a.code} name={a.name} rarity={rarity} showCode={false} /><RarityBadge rarity={rarity} /></span>}
      what={<span className="mono faint">{a.code}</span>}
      status={a.state} starts={a.starts_at} ends={a.ends_at} now={now} cancelledAt={a.cancelled_at} by={a.created_by} at={a.created_at}
      actions={admin && (a.state === "open" || a.state === "coming") ? <Btn label={t("Call off the auction")} kind="sm danger-soft" icon={X} busy={busy} onClick={() => void cancel()} /> : null}>
      <div className="ops-figures cols-3">
        <div>
          <span>{a.leader ? t("Leading bid") : t("Least bid")}</span>
          <b>{fmtNum(a.leader ? a.bid : a.min_bid)}</b>
          {a.leader ? <PersonLink name={a.leader} /> : <small>{t("no bid yet")}</small>}
        </div>
        <div>
          <span>{t("Next bid")}</span>
          <b>{fmtNum(next)}</b>
          <small>{tf("raises of {n}", { n: fmtNum(a.min_increment) })}</small>
        </div>
        <div>
          <span>{t("Bids")}</span>
          <b>{fmtNum(a.bids)}</b>
          <small>{a.bids > a.latest_bids.length ? tf("{n}+ bidders", { n: fmtNum(bidders) }) : tn(bidders, "{n} bidder", "{n} bidders")}</small>
        </div>
      </div>
      {a.latest_bids.length ? (
        <div className="ops-bids">
          <table className="data compact">
            <thead><tr><th>{t("Bidder")}</th><th className="num">{t("Bid")}</th><th>{t("When")}</th></tr></thead>
            <tbody>
              {bids.map((b, k) => (
                <tr key={k} className={k === 0 && a.leader ? "ops-lead-bid" : ""}>
                  <td><PersonLink name={b.username} /></td>
                  <td className="num">{fmtNum(b.amount)}</td>
                  <td className="nowrap faint"><TimeAgo at={b.at} /></td>
                </tr>
              ))}
            </tbody>
          </table>
          {a.latest_bids.length > 3 ? (
            <Btn label={all ? t("Show fewer") : tn(a.latest_bids.length, "Show the latest {n} bid", "Show the latest {n} bids")} kind="sm ghost" onClick={() => setAll((x) => !x)} />
          ) : null}
        </div>
      ) : null}
    </ScheduleCard>
  );
}

function AuctionDialog({ d, onClose }: { d: Auctions; onClose: () => void }) {
  const { t, tf, tn, fmtNum, fmtDate } = useLocale();
  const { toast } = useToasts();
  const refresh = useRefresh();
  const uid = useId();
  const [code, setCode] = useState("");
  const [[starts, ends], setRange] = useState<[string, string]>([toLocalInput(minuteNow()), toLocalInput(minuteNow() + 3 * 86400)]);
  const [minBid, setMinBid] = useState("");
  const [inc, setInc] = useState("100");
  const [error, setError] = useState<{ text: string; where: "item" | "when" | "bids" | null } | null>(null);
  const [sending, setSending] = useState(false);
  const item = d.items.find((i) => i.code === code);
  const a = fromLocalInput(starts);
  const b = fromLocalInput(ends);
  const pick = (c: string) => {
    setCode(c);
    const i = d.items.find((x) => x.code === c);
    // A start at half the shop's price, when it has one.
    if (!minBid && i?.price) setMinBid(String(Math.max(1, Math.round(i.price / 2 / 100) * 100)));
  };
  const presets: [string, () => [number, number]][] = [1, 3, 7].map((n) => [tn(n, "From now, {n} day", "From now, {n} days"), () => [minuteNow(), minuteNow() + n * 86400]]);
  const save = async () => {
    if (sending) return;
    const mb = Number(minBid);
    const mi = Number(inc);
    let problem: { text: string; where: "item" | "when" | "bids" | null } | null = null;
    if (!code) problem = { text: t("Choose the item."), where: "item" };
    else if (!(a && b)) problem = { text: t("Choose when it starts and ends."), where: "when" };
    else if (b <= Math.max(a, Date.now() / 1000) + 60) problem = { text: t("The auction must end after it starts."), where: "when" };
    else if (b - a > d.limits.max_days * 86400) problem = { text: tf("An auction lasts {n} days at most.", { n: d.limits.max_days }), where: "when" };
    else if (!(Number.isInteger(mb) && mb >= 1 && mb <= d.limits.max_bid) || !(Number.isInteger(mi) && mi >= 1 && mi <= d.limits.max_bid)) problem = { text: t("The least bid and raise are 1 coin or more."), where: "bids" };
    setError(problem);
    if (problem) return;
    setSending(true);
    try {
      await api("/auctions", { method: "POST", body: { code, starts_at: a, ends_at: b, min_bid: mb, min_increment: mi } });
      toast(t("Auction opened."));
      void refresh();
      onClose();
    } catch (e) {
      setError({ text: e instanceof Error ? e.message : String(e), where: null });
      setSending(false);
    }
  };
  const badBids = error?.where === "bids";
  return (
    <Modal title={t("Schedule an auction")} icon={Gavel} wide onClose={onClose}
      text={t("Items sold for coins or only won. A bid holds the bidder's coins; whoever is outbid gets them back at once; the winner gets the item for good.")}
      footer={
        <>
          <button type="button" className="btn" onClick={onClose}>{t("Cancel")}</button>
          <button type="button" data-primary className="btn primary" disabled={sending} onClick={() => void save()}>
            {sending ? <Spinner /> : <Gavel className="icon" aria-hidden />}
            {t("Open the auction")}
          </button>
        </>
      }>
      <div className="ops-form-part">
        <div className={"field" + (error?.where === "item" ? " invalid" : "")}>
          <span className="label">{t("Item")}</span>
          <ItemPicker label={t("Item")} items={d.items.map((i) => ({ code: i.code, name: i.name, rarity: i.rarity, price: i.price }))} value={code} onChange={(v) => pick(String(v))} height={220} />
        </div>
      </div>
      <div className="ops-form-part">
        <RangeFields idPrefix={uid} starts={starts} ends={ends} onChange={(x, y) => setRange([x, y])} presets={presets} invalid={error?.where === "when"} />
      </div>
      <div className="ops-form-part">
        <div className="grid-2">
          <div className="field">
            <label className="label" htmlFor={uid + "-min"}>{t("Least bid (coins)")}</label>
            <input id={uid + "-min"} className={"input num" + (badBids ? " invalid" : "")} type="number" min={1} max={d.limits.max_bid} step={100} value={minBid} onChange={(e) => setMinBid(e.target.value)} />
            <div className="hint">{item?.price ? tf("The shop sells it for {n} coins.", { n: fmtNum(item.price) }) : t("The first bid is at least this.")}</div>
          </div>
          <div className="field">
            <label className="label" htmlFor={uid + "-inc"}>{t("Least raise (coins)")}</label>
            <input id={uid + "-inc"} className={"input num" + (badBids ? " invalid" : "")} type="number" min={1} max={d.limits.max_bid} step={50} value={inc} onChange={(e) => setInc(e.target.value)} />
            <div className="hint">{t("Each bid tops the leading one by at least this.")}</div>
          </div>
        </div>
        <div className="hint">{tf("Up to {n} days. A bid in the last {m} minutes moves the end {m} minutes later.", { n: d.limits.max_days, m: Math.round(d.limits.snipe_window_secs / 60) })}</div>
      </div>
      <div className="ops-preview" aria-live="polite">
        <span className="ops-preview-label"><Eye className="icon" aria-hidden />{t("Players see")}</span>
        {item ? (
          <span className="ops-preview-title ops-auction-title"><ItemLabel code={item.code} name={item.name} rarity={item.rarity} showCode={false} /><RarityBadge rarity={item.rarity} /></span>
        ) : <span className="faint">{t("Choose the item.")}</span>}
        <div className="ops-preview-lines">
          {Number(minBid) > 0 ? <span>{tf("Bids from {n} coins, raises of {m}", { n: fmtNum(Number(minBid)), m: fmtNum(Number(inc) || 0) })}</span> : null}
          {a && b && b > a ? <span className="num">{tf("{from} → {to}", { from: fmtDate(a), to: fmtDate(b) })}</span> : null}
        </div>
      </div>
      {error ? <AlertBox tone="danger" title={error.text} /> : null}
    </Modal>
  );
}
