"use client";

import { CalendarClock, CalendarDays, Eye, History, Pencil, Percent, Sparkles, Tag, X } from "lucide-react";
import { useId, useState } from "react";
import { fromLocalInput, toLocalInput } from "@/admin/components/events/event-words";
import { CATEGORY, ItemPicker, fromCatalog, useCatalog, useItemWords } from "@/admin/components/items";
import { EmptyCard, PastTable, RangeFields, ScheduleCard, Section, minuteNow, useQuickRanges } from "@/admin/components/ops/schedule";
import { useRefresh } from "@/admin/components/providers";
import { useDialogs } from "@/admin/components/providers/dialogs";
import { useLocale } from "@/admin/components/providers/locale";
import { useToasts } from "@/admin/components/providers/toasts";
import { AlertBox, Btn, Kpi, PageHead, Segmented, Spinner, Updated, useBusy } from "@/admin/components/ui/bits";
import { Loaded, updatedAt } from "@/admin/components/ui/loaded";
import { Modal } from "@/admin/components/ui/modal";
import { api, seg } from "@/admin/lib/api";
import { charCount } from "@/admin/lib/format";
import { useApi, useIsAdmin } from "@/admin/lib/hooks";
import type { CatalogItem, Promotion, Promotions } from "@/admin/lib/types";
import "@/admin/styles/ops.css";

export default function PromotionsPage() {
  const { t, tf, tn, fmtNum, ago } = useLocale();
  const admin = useIsAdmin();
  const dialogs = useDialogs();
  const what = usePromotionWhat();
  const q = useApi<Promotions>("/promotions", { refetchInterval: 30000 });
  const catalog = useCatalog();
  return (
    <Loaded queries={[q, catalog]}>
      {(d, e) => {
        const live = d.promotions.filter((p) => p.status === "live").sort((a, b) => a.ends_at - b.ends_at);
        const next = d.promotions.filter((p) => p.status === "scheduled").sort((a, b) => a.starts_at - b.starts_at);
        const past = d.promotions.filter((p) => p.status === "ended" || p.status === "cancelled").slice(0, 20);
        const best = Math.max(0, ...live.filter((p) => p.kind === "discount").map((p) => p.percent));
        const open = (p?: Promotion) => dialogs.open((close) => <PromotionDialog d={d} catalog={e.catalog} editing={p} onClose={close} />);
        const card = (p: Promotion) => <PromotionCard key={p.id} p={p} now={d.now} catalog={e.catalog} onEdit={() => open(p)} />;
        const scheduleBtn = admin ? <Btn label={t("Schedule a promotion")} kind="primary" icon={Percent} onClick={() => open()} /> : null;
        return (
          <div>
            <PageHead title={t("Promotions")} sub={t("Sales and showcases in the shop, with a start and an end")}>
              <Updated at={updatedAt(q)} onRefresh={() => void q.refetch()} />
              {scheduleBtn}
            </PageHead>
            {admin ? null : (
              <div className="ops-lead">
                <AlertBox tone="info" title={t("Only administrators schedule promotions")} text={t("They change what the shop charges.")} />
              </div>
            )}
            <div className="kpis cols-3 ops-kpis">
              <Kpi label={t("Running now")} value={fmtNum(live.length)} sub={best ? tf("up to {n}% off", { n: best }) : t("no sale")} icon={Percent} tone={live.length ? "success" : ""} />
              <Kpi label={t("Coming up")} value={fmtNum(next.length)} sub={next.length ? tf("the next {when}", { when: ago(next[0].starts_at) }) : t("nothing scheduled")}
                icon={CalendarDays} tone={next.length ? "info" : ""} href="/admin/calendar" />
              <Kpi label={t("Players see")} value={tf("{n} days ahead", { n: 3 })} sub={t("what runs and starts within 3 days")} icon={Eye} />
            </div>
            <Section title={t("Running now")} count={live.length}
              empty={<EmptyCard icon={Percent} title={t("No promotion is running")} text={t("The shop charges its usual prices.")} />}>
              {live.map(card)}
            </Section>
            <Section title={t("Coming up")} count={next.length}
              empty={<EmptyCard icon={CalendarClock} title={t("Nothing scheduled")} text={admin ? t("A sale or a showcase, scheduled ahead: players see it three days before.") : null} action={scheduleBtn} />}>
              {next.map(card)}
            </Section>
            {past.length ? (
              <Section title={t("Past")} sub={t("The latest 20")} empty={null}>
                {[
                  <PastTable key="past" label={t("Promotion")} rows={past.map((p) => ({
                    key: p.id, icon: p.kind === "discount" ? Percent : Sparkles, tone: p.kind === "discount" ? "warning" : "info",
                    title: p.title, what: [what(p), coverage(p, tn)].filter(Boolean).join(" · "), starts: p.starts_at, ends: p.ends_at, status: p.status, cancelledAt: p.cancelled_at, by: p.created_by,
                  }))} />,
                ]}
              </Section>
            ) : (
              <p className="hint ops-foot-note"><History className="icon" aria-hidden />{t("Promotions that ended or were called off are listed here.")}</p>
            )}
          </div>
        );
      }}
    </Loaded>
  );
}

/** What a promotion covers, in words: "1 category · 3 items". */
function coverage(p: Pick<Promotion, "codes" | "categories">, tn: (n: number, one: string, many: string) => string) {
  return [
    p.categories.length ? tn(p.categories.length, "{n} whole category", "{n} whole categories") : null,
    p.codes.length ? tn(p.codes.length, "{n} item", "{n} items") : null,
  ].filter(Boolean).join(" · ");
}

/** What a promotion does, in a line. */
function usePromotionWhat() {
  const { t, tf } = useLocale();
  return (p: Pick<Promotion, "kind" | "percent">) => (p.kind === "discount" ? tf("{n}% off", { n: p.percent }) : t("Shown first, highlighted"));
}

/** A promotion's categories and items, with the sale's price. */
function Covered({ p, catalog }: { p: Pick<Promotion, "kind" | "percent" | "codes" | "categories">; catalog: CatalogItem[] }) {
  const { t, fmtNum } = useLocale();
  const words = useItemWords();
  const byCode = new Map(catalog.map((i) => [i.code, i]));
  return (
    <div className="ops-items">
      {p.categories.map((c) => (
        <span key={c} className="ops-item" title={t("A whole category")}>
          <Tag className="icon" aria-hidden />
          <span className="ops-item-name">{words.category(c)}</span>
          <span className="faint">{t("whole category")}</span>
        </span>
      ))}
      {p.codes.map((c) => {
        const i = byCode.get(c);
        const price = i?.coins;
        return (
          <span key={c} className="ops-item" title={c}>
            <span className={"rdot r-" + (i?.rarity || "none")} aria-hidden />
            <span className={"ops-item-name r-text r-" + (i?.rarity || "")}>{i?.name || c}</span>
            {price && p.kind === "discount" ? (
              <span className="num"><s>{fmtNum(price)}</s> <span className="ops-item-price">{fmtNum(Math.round((price * (100 - p.percent)) / 100))}</span></span>
            ) : price ? <span className="faint num">{fmtNum(price)}</span> : null}
          </span>
        );
      })}
    </div>
  );
}

function PromotionCard({ p, now, catalog, onEdit }: { p: Promotion; now: number; catalog: CatalogItem[]; onEdit: () => void }) {
  const { t, tf, tn } = useLocale();
  const admin = useIsAdmin();
  const dialogs = useDialogs();
  const { attempt } = useToasts();
  const refresh = useRefresh();
  const what = usePromotionWhat();
  const [busy, run] = useBusy();
  const cancel = async () => {
    const ok = await dialogs.confirm({
      title: tf("Call off “{name}”?", { name: p.title }),
      text: p.status === "live" ? t("The shop's prices go back at once; players stop seeing it.") : t("Players stop seeing it coming."),
      confirm: t("Call off the promotion"),
    });
    if (ok && (await run(() => attempt(() => api("/promotions/" + seg(p.id) + "/cancel", { method: "POST" }), t("Promotion called off."))))) void refresh();
  };
  const open = p.status === "live" || p.status === "scheduled";
  const discount = p.kind === "discount";
  return (
    <ScheduleCard icon={discount ? Percent : Sparkles} tone={discount ? "warning" : "info"} title={p.title}
      what={[what(p), coverage(p, tn)].filter(Boolean).join(" · ")} status={p.status} starts={p.starts_at} ends={p.ends_at} now={now} cancelledAt={p.cancelled_at}
      by={p.created_by} at={p.created_at}
      actions={admin && open ? (
        <>
          <Btn label={t("Edit")} kind="sm" icon={Pencil} onClick={onEdit} />
          <Btn label={t("Call off the promotion")} kind="sm danger-soft" icon={X} busy={busy} onClick={() => void cancel()} />
        </>
      ) : null}>
      <Covered p={p} catalog={catalog} />
    </ScheduleCard>
  );
}

function PromotionDialog({ d, catalog, editing, onClose }: { d: Promotions; catalog: CatalogItem[]; editing?: Promotion; onClose: () => void }) {
  const { t, tf, fmtNum, fmtDate, fmtDuration } = useLocale();
  const { toast } = useToasts();
  const refresh = useRefresh();
  const what = usePromotionWhat();
  const quick = useQuickRanges();
  const uid = useId();
  const [title, setTitle] = useState(editing?.title || "");
  const [kind, setKind] = useState<Promotion["kind"]>(editing?.kind || "discount");
  const [percent, setPercent] = useState(String(editing?.percent || 20));
  const [codes, setCodes] = useState<string[]>(editing?.codes || []);
  const [cats, setCats] = useState<string[]>(editing?.categories || []);
  const [[starts, ends], setRange] = useState<[string, string]>([
    toLocalInput(editing?.starts_at || minuteNow()), toLocalInput(editing?.ends_at || minuteNow() + 2 * 86400),
  ]);
  const [error, setError] = useState<{ text: string; where: "title" | "percent" | "what" | "when" | null } | null>(null);
  const [sending, setSending] = useState(false);
  const discount = kind === "discount";
  // A sale is on items sold for coins; a showcase may show any.
  const items = catalog.filter((i) => (discount ? !!i.coins : i.how !== "free")).map(fromCatalog);
  const pct = Number(percent);
  const a = fromLocalInput(starts);
  const b = fromLocalInput(ends);
  const n = charCount(title);

  const save = async () => {
    if (sending) return;
    let problem: { text: string; where: "title" | "percent" | "what" | "when" | null } | null = null;
    if (!title.trim()) problem = { text: t("Give the promotion a title."), where: "title" };
    else if (n > d.limits.max_title) problem = { text: tf("“{field}” is too long.", { field: t("Title") }), where: "title" };
    else if (discount && !(Number.isInteger(pct) && pct >= 1 && pct <= d.limits.max_percent)) problem = { text: tf("A discount is 1% to {n}% off.", { n: d.limits.max_percent }), where: "percent" };
    else if (!codes.length && !cats.length) problem = { text: t("Choose items or categories."), where: "what" };
    else if (!(a && b)) problem = { text: t("Choose when it starts and ends."), where: "when" };
    else if (b <= a) problem = { text: t("The promotion must end after it starts."), where: "when" };
    else if (b - a > d.limits.max_days * 86400) problem = { text: tf("A promotion lasts {n} days at most.", { n: d.limits.max_days }), where: "when" };
    setError(problem);
    if (problem) return;
    setSending(true);
    try {
      const body = { title: title.trim(), kind, percent: discount ? pct : 0, codes, categories: cats, starts_at: a, ends_at: b };
      await api(editing ? "/promotions/" + seg(editing.id) : "/promotions", { method: "POST", body });
      toast(editing ? t("Promotion changed.") : t("Promotion scheduled."));
      void refresh();
      onClose();
    } catch (e) {
      setError({ text: e instanceof Error ? e.message : String(e), where: null });
      setSending(false);
    }
  };

  return (
    <Modal title={editing ? tf("Change “{name}”", { name: editing.title }) : t("Schedule a promotion")} icon={Percent} wide onClose={onClose}
      text={t("Players see it at once in the shop (and three days before it starts); purchases and presents charge the sale's price.")}
      footer={
        <>
          <button type="button" className="btn" onClick={onClose}>{t("Cancel")}</button>
          <button type="button" data-primary className="btn primary" disabled={sending} onClick={() => void save()}>
            {sending ? <Spinner /> : null}
            {editing ? t("Save") : t("Schedule")}
          </button>
        </>
      }>
      <div className="ops-form-part">
        <div className="field">
          <label className="label" htmlFor={uid + "-t"}>
            <span>{t("Title")}</span>
            <span className={"counter" + (n > d.limits.max_title ? " over" : "")}>{fmtNum(n)} / {fmtNum(d.limits.max_title)}</span>
          </label>
          <input id={uid + "-t"} className={"input" + (error?.where === "title" ? " invalid" : "")} placeholder={t("Weekend sale")} value={title}
            aria-invalid={error?.where === "title" || undefined} onChange={(e) => setTitle(e.target.value)} />
          <div className="hint">{t("Players see it as written (in one language).")}</div>
        </div>
        <div className="grid-2">
          <div className="field">
            <span className="label">{t("Kind")}</span>
            <Segmented<Promotion["kind"]> name={t("Kind")} value={kind} onChange={setKind} options={[["discount", t("Sale")], ["featured", t("Showcase")]]} />
            <div className="hint">{discount ? t("A sale takes a percentage off items sold for coins.") : t("A showcase shows its items first in the shop, highlighted, at their usual price.")}</div>
          </div>
          {discount ? (
            <div className="field">
              <label className="label" htmlFor={uid + "-p"}>{t("Percent off")}</label>
              <div className="ops-inline">
                <input id={uid + "-p"} className={"input num w-num" + (error?.where === "percent" ? " invalid" : "")} type="number" min={1} max={d.limits.max_percent}
                  value={percent} onChange={(e) => setPercent(e.target.value)} />
                <div className="chips">
                  {[10, 20, 30, 50].map((x) => <button key={x} type="button" aria-pressed={pct === x} className={"chip" + (pct === x ? " on" : "")} onClick={() => setPercent(String(x))}>{x}%</button>)}
                </div>
              </div>
              <div className="hint">{tf("1% to {n}%.", { n: d.limits.max_percent })}</div>
            </div>
          ) : null}
        </div>
      </div>
      <div className="ops-form-part">
        <div className="ops-form-title">{t("What it covers")}</div>
        <div className="field">
          <span className="label">{t("Whole categories")}</span>
          <div className="chips" role="group" aria-label={t("Whole categories")}>
            {d.categories.map((c) => {
              const on = cats.includes(c);
              return (
                <button key={c} type="button" role="checkbox" aria-checked={on} className={"chip" + (on ? " on" : "")}
                  onClick={() => setCats(on ? cats.filter((x) => x !== c) : [...cats, c])}>{t(CATEGORY[c] || c)}</button>
              );
            })}
          </div>
        </div>
        <div className={"field" + (error?.where === "what" ? " invalid" : "")}>
          <span className="label">{t("Items")}</span>
          <ItemPicker label={t("Items")} items={items} value={codes} onChange={(v) => setCodes(v as string[])} multiple height={220} />
        </div>
      </div>
      <div className="ops-form-part">
        <RangeFields idPrefix={uid} starts={starts} ends={ends} onChange={(x, y) => setRange([x, y])} presets={quick} invalid={error?.where === "when"} />
      </div>
      <div className="ops-preview" aria-live="polite">
        <span className="ops-preview-label"><Eye className="icon" aria-hidden />{t("Players see")}</span>
        <span className="ops-preview-title">{title.trim() || t("Weekend sale")} · {what({ kind, percent: pct || 0 })}</span>
        {codes.length || cats.length ? <Covered p={{ kind, percent: pct || 0, codes, categories: cats }} catalog={catalog} /> : <span className="faint">{t("Choose items or categories.")}</span>}
        {a && b && b > a ? <span className="muted num">{tf("{from} → {to} ({length})", { from: fmtDate(a), to: fmtDate(b), length: fmtDuration(b - a) })}</span> : null}
      </div>
      {error ? <AlertBox tone="danger" title={error.text} /> : null}
    </Modal>
  );
}
