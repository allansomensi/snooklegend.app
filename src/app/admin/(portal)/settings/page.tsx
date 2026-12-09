"use client";

import {
  CalendarClock, Coins, FileText, Gamepad2, Gauge, Gift, Info, MessagesSquare, Pencil, RotateCcw, Search, SlidersHorizontal, Trophy, X, type LucideIcon,
} from "lucide-react";
import Link from "@/admin/components/link";
import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from "react";
import { ItemLabel, ItemPicker, fromCatalog, useCatalog } from "@/admin/components/items";
import { useRefresh } from "@/admin/components/providers";
import { useDialogs } from "@/admin/components/providers/dialogs";
import { useLocale } from "@/admin/components/providers/locale";
import { useToasts } from "@/admin/components/providers/toasts";
import { AlertBox, Badge, Btn, Empty, PageHead, Segmented, TimeAgo, Updated, useBusy } from "@/admin/components/ui/bits";
import { FormDialog } from "@/admin/components/ui/form-dialog";
import { Loaded, updatedAt } from "@/admin/components/ui/loaded";
import { Modal } from "@/admin/components/ui/modal";
import { msg } from "@/admin/i18n";
import { api, seg } from "@/admin/lib/api";
import { charCount } from "@/admin/lib/format";
import { useApi, useDebouncedParam, useIsAdmin, useQueryParams } from "@/admin/lib/hooks";
import { checkSetting, offsetLabel, sameValue } from "@/admin/lib/ops";
import type { Setting, SettingValue } from "@/admin/lib/types";
import "@/admin/styles/ops.css";
import "@/admin/styles/modes.css";

/** The groups, in order: their name, what they are about, their icon. */
const GROUPS: [string, string, string, LucideIcon][] = [
  ["games", msg("Games"), msg("The shot clock and coming back after losing the connection"), Gamepad2],
  ["lounge", msg("The lounge"), msg("The welcome message, the chat and the “looking for a game” board"), MessagesSquare],
  ["limits", msg("Limits"), msg("What one address and one connection may do"), Gauge],
  ["tournaments", msg("Tournaments"), msg("How many at once, no-shows and the house's cut"), Trophy],
  ["weekly_cup", msg("The weekly cup"), msg("When it is played and how"), CalendarClock],
  ["economy", msg("Economy"), msg("Prices, the daily bonus and VIP's item of the month"), Coins],
];

/** Each setting's name and what it does, in the portal's languages (the
 * server's own words, in English, for one this portal doesn't know). */
const WORDS: Record<string, [string, string]> = {
  shot_clock_secs: [msg("Shot clock"), msg("Seconds for each shot (from the next shot clock).")],
  reconnect_grace_secs: [msg("Time to come back"), msg("Seconds a player who lost the connection has to come back before losing the game.")],
  motd: [msg("Welcome message"), msg("The message at the top of the lounge.")],
  chat_history: [msg("Chat lines kept"), msg("Lounge chat lines kept and shown to who arrives.")],
  seek_lifetime_secs: [msg("“Looking for a game” notes"), msg("Seconds a note stays on the board.")],
  max_connections_per_ip: [msg("Connections per address"), msg("Connections at once from one address (a home, a phone; IPv6 by its /64).")],
  messages_per_sec: [msg("Messages per second"), msg("Messages a second one connection may send, sustained (aiming sends about 20). New connections.")],
  message_burst: [msg("Message burst"), msg("Messages one connection may send at once. New connections.")],
  max_open_tournaments: [msg("Tournaments at once"), msg("Tournaments open at once (taking names or running).")],
  tournament_no_show_secs: [msg("No-show"), msg("Seconds a tournament player may be missing when their game is ready before losing it.")],
  tournament_house_cut_percent: [msg("The house's cut"), msg("Percent of the entry fees the house keeps (coins that leave the economy); the rest is prizes. Tournaments opened from now on.")],
  cup_enabled: [msg("Weekly cup on"), msg("The server organises the weekly cup.")],
  cup_name: [msg("Name"), msg("The cup's name (“Saturday Cup”).")],
  cup_weekday: [msg("Day"), msg("The day of the week it is played.")],
  cup_time: [msg("Time"), msg("When it starts, in the time zone below.")],
  cup_utc_offset_minutes: [msg("Time zone"), msg("The local time's offset from UTC, in minutes (Brasília: −180).")],
  cup_rules: [msg("Rules"), msg("The rules it is played under.")],
  cup_format: [msg("Format"), msg("Arena (points until time is up) or knockout.")],
  cup_minutes: [msg("Arena length"), msg("How long an arena lasts, in minutes.")],
  cup_size: [msg("Knockout seats"), msg("A knockout's seats.")],
  cup_entry_fee: [msg("Entry fee"), msg("Coins to enter (0: free).")],
  cup_house_prize: [msg("Prize from the house"), msg("Coins the house adds to the prizes.")],
  name_change_price: [msg("Username change price"), msg("Coins a username change costs once the free ones are used (0: no more changes).")],
  daily_bonus_base: [msg("Daily bonus, first day"), msg("The daily bonus's coins on the first day.")],
  daily_bonus_step: [msg("Daily bonus, each day more"), msg("Coins more each day in a row (the streak ends on a day missed).")],
  daily_streak_days: [msg("Daily bonus, top day"), msg("The day of the streak whose bonus is the highest (it stays there after).")],
  time_attack_prize_1: [msg("Against the clock: 1st place"), msg("Coins to the week's quickest player, paid on Monday.")],
  time_attack_prize_2: [msg("Against the clock: 2nd place"), msg("Coins to the week's second quickest, paid on Monday.")],
  time_attack_prize_3: [msg("Against the clock: 3rd place"), msg("Coins to the week's third quickest, paid on Monday.")],
  vip_month_item: [msg("VIP's item of the month"), msg("Instead of the catalogue's vip_month_YYYY_MM (empty: the catalogue's).")],
};

/** Settings counted in coins (their value is shown as coins). */
const COINS = new Set([
  "cup_entry_fee", "cup_house_prize", "name_change_price", "daily_bonus_base", "daily_bonus_step", "time_attack_prize_1", "time_attack_prize_2", "time_attack_prize_3",
]);

const SOURCES: Record<string, [string, string, string]> = {
  default: [msg("Built in"), "outline", msg("The server's own value")],
  env: [msg("Environment"), "info", msg("From an environment variable of the server")],
  portal: [msg("Set here"), "accent", msg("Set in this portal: it wins over the environment until it is reset")],
};

const WEEKDAYS = [0, 1, 2, 3, 4, 5, 6];

export default function SettingsPage() {
  const { t } = useLocale();
  const q = useApi<{ settings: Setting[]; now: number }>("/settings");
  return (
    <div>
      <PageHead title={t("Live settings")} sub={t("Applied at once, without a restart · a value set here wins over the environment until it is reset")}>
        {q.data ? <Updated at={updatedAt(q)} onRefresh={() => void q.refetch()} /> : null}
        <Link className="btn" href={"/admin/audit?action=setting"}>
          <FileText className="icon" aria-hidden />
          {t("Changes in the audit log")}
        </Link>
      </PageHead>
      <Loaded queries={[q]}>{(d) => <SettingsView settings={d.settings} />}</Loaded>
    </div>
  );
}

/** How the page speaks of a setting: its name and text in the language
 * chosen, its value in words ("30 min", "Saturday", "1,500 coins"). */
function useSettingWords() {
  const { t, tf, tn, lang, fmtNum, fmtPct, fmtDuration, fmtMinutes } = useLocale();
  const weekday = (d: number) => {
    const w = new Intl.DateTimeFormat(lang, { weekday: "long", timeZone: "UTC" }).format(new Date(Date.UTC(2026, 10, 1 + d)));
    return w.charAt(0).toLocaleUpperCase(lang) + w.slice(1);
  };
  const choiceWord = (v: string) =>
    ({ brazilian: t("Brazilian rules"), official: t("Official rules"), arena: t("Arena"), knockout: t("Knockout") } as Record<string, string>)[v] || v;
  const words = (s: Setting): [string, string] => (WORDS[s.key] ? [t(WORDS[s.key][0]), t(WORDS[s.key][1])] : [s.key, s.description]);
  /** A number of the setting in its unit (a range's ends, its value). */
  const amount = (s: Setting, n: number): string => {
    if (s.key.endsWith("_secs")) return seconds(n);
    if (s.key === "cup_minutes") return seconds(n * 60);
    if (s.key.endsWith("_percent")) return fmtPct(n, 0);
    if (s.key === "cup_utc_offset_minutes") return offsetLabel(n);
    if (s.key === "chat_history") return tn(n, "{n} line", "{n} lines");
    if (s.key === "daily_streak_days") return tn(n, "{n} day", "{n} days");
    if (COINS.has(s.key)) return tf("{n} coins", { n: fmtNum(n) });
    return fmtNum(n);
  };
  /** A length of time, exact: "45 s", "1 min 30 s", "30 min", "2 hours", "1 day". */
  const seconds = (n: number): string => {
    if (n < 60) return tf("{s} s", { s: fmtNum(n) });
    if (n % 60) return tf("{m} min {s} s", { m: fmtNum(Math.floor(n / 60)), s: fmtNum(n % 60) });
    if (n % 3600 === 0) return fmtMinutes(n / 60);
    return fmtDuration(n);
  };
  /** A value in words; null for none. */
  const show = (s: Setting, v: SettingValue | null | undefined): string | null => {
    if (v === null || v === undefined) return null;
    if (s.type === "bool") return v ? t("On") : t("Off");
    if (s.type === "choice") return choiceWord(String(v));
    if (s.key === "cup_weekday") return weekday(Number(v));
    if (s.key === "cup_entry_fee" && v === 0) return t("free");
    if (s.type === "int" && typeof v === "number") return amount(s, v);
    if (v === "") return s.type === "item" ? t("The catalogue's") : t("empty");
    return String(v);
  };
  /** The values allowed, in words; null when the control says it. */
  const range = (s: Setting): string | null => {
    const r = s.range || {};
    if (s.type === "int" && s.key !== "cup_weekday" && r.min !== undefined && r.max !== undefined) {
      return tf("{min} to {max}", { min: amount(s, r.min), max: amount(s, r.max) });
    }
    if (s.type === "text" && r.max_length) return tf("{n} characters at most.", { n: fmtNum(r.max_length) });
    return null;
  };
  /** What a number means when its unit says more than the figure ("30 min"). */
  const meaning = (s: Setting, v: SettingValue): string | null => {
    if (s.type !== "int" || s.key === "cup_weekday" || typeof v !== "number") return null;
    const m = show(s, v);
    return m && m !== fmtNum(v) ? m : null;
  };
  return { words, show, range, meaning, weekday, choiceWord };
}

function SettingsView({ settings }: { settings: Setting[] }) {
  const { t, tf, tn, fmtNum } = useLocale();
  const admin = useIsAdmin();
  const { words } = useSettingWords();
  const { get, set } = useQueryParams();
  const [search, setSearch] = useDebouncedParam("q", 200);
  const term = get("q").trim().toLowerCase();
  const changedOnly = get("only") === "changed";
  const changed = settings.filter((s) => s.source !== "default");
  const shown = settings.filter((s) => {
    if (changedOnly && s.source === "default") return false;
    if (!term) return true;
    const [name, text] = words(s);
    return (s.key + " " + name + " " + text).toLowerCase().includes(term);
  });
  const groups = [...GROUPS.map((g) => g[0]), ...new Set(settings.map((s) => s.group).filter((g) => !GROUPS.some((x) => x[0] === g)))];
  const visible = groups.filter((g) => shown.some((s) => s.group === g));
  const [current, setCurrent] = useState<string | null>(null);
  const searchBox = useRef<HTMLInputElement>(null);

  // The group in view is marked in the index (the one nearest the top).
  useEffect(() => {
    const els = visible.map((g) => document.getElementById("group-" + g)).filter((e): e is HTMLElement => !!e);
    if (!els.length || typeof IntersectionObserver === "undefined") return;
    const seen = new Map<string, boolean>();
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) seen.set(e.target.id, e.isIntersecting);
        const first = els.find((el) => seen.get(el.id));
        if (first) setCurrent(first.id.slice("group-".length));
      },
      { rootMargin: "-72px 0px -55% 0px" },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [visible.join(",")]); // eslint-disable-line react-hooks/exhaustive-deps

  // A link to a group (#group-economy) works once the groups are drawn.
  useEffect(() => {
    const id = decodeURIComponent(location.hash.slice(1));
    if (id) document.getElementById(id)?.scrollIntoView({ block: "start" });
  }, []);

  const clear = () => {
    setSearch("");
    set({ q: null, only: null });
    searchBox.current?.focus();
  };
  const meta = (g: string) => GROUPS.find((x) => x[0] === g);

  return (
    <div className="adm-settings">
      <aside className="adm-set-side" aria-label={t("Groups")}>
        <div className="adm-set-search">
          <Search className="icon" aria-hidden />
          <input ref={searchBox} className="input" type="search" placeholder={t("Find a setting")} aria-label={t("Find a setting")} value={search}
            onChange={(e) => setSearch(e.target.value)} />
        </div>
        <Segmented<string> name={t("Filter")} value={changedOnly ? "changed" : "all"} onChange={(v) => set({ only: v === "all" ? null : v })}
          options={[["all", t("All"), settings.length], ["changed", t("Changed"), changed.length]]} />
        <nav className="adm-set-index">
          {groups.map((g) => {
            const m = meta(g);
            const Icon = m?.[3] || SlidersHorizontal;
            const n = shown.filter((s) => s.group === g).length;
            const mine = settings.filter((s) => s.group === g && s.source !== "default").length;
            return (
              <a key={g} href={"#group-" + g} className={"adm-set-link" + (current === g ? " on" : "") + (n ? "" : " off")} aria-current={current === g ? "location" : undefined}
                aria-disabled={n ? undefined : true} tabIndex={n ? undefined : -1}
                onClick={() => setCurrent(g)}>
                <Icon className="icon" aria-hidden />
                <span className="grow ellipsis">{t(m?.[1] || g)}</span>
                {mine ? <i className="adm-set-dot" title={tn(mine, "{n} setting changed", "{n} settings changed")} /> : null}
                <span className="adm-set-count">{fmtNum(n)}</span>
              </a>
            );
          })}
        </nav>
        <p className="adm-set-legend">
          <Info className="icon" aria-hidden />
          <span>{t("A value without a mark is built in; a mark says when it comes from the server's environment or was set here.")}</span>
        </p>
      </aside>

      <div className="stack adm-set-main">
        {admin ? null : <AlertBox tone="info" title={t("Only administrators change the settings")} text={t("You see them as they are now.")} />}
        {term || changedOnly ? (
          <div className="adm-set-found" role="status">
            <span>{tf("{n} of {all} settings", { n: fmtNum(shown.length), all: fmtNum(settings.length) })}</span>
            <Btn label={t("Clear the search")} kind="sm ghost" icon={X} onClick={clear} />
          </div>
        ) : null}
        {!shown.length ? (
          <section className="card">
            <Empty icon={Search} title={t("No setting matches")} text={changedOnly && !term ? t("Every setting has its built-in value.") : t("Try another word, or clear the search.")} />
          </section>
        ) : null}
        {visible.map((g) => {
          const list = shown.filter((s) => s.group === g);
          const m = meta(g);
          const Icon = m?.[3] || SlidersHorizontal;
          return (
            <section key={g} id={"group-" + g} className="card adm-set-group" aria-labelledby={"group-title-" + g}>
              <div className="card-head">
                <div className="card-title">
                  <span className="card-icon" aria-hidden><Icon className="icon" /></span>
                  <div>
                    <h3 id={"group-title-" + g}>{t(m?.[1] || g)}</h3>
                    {m ? <div className="sub">{t(m[2])}</div> : null}
                  </div>
                </div>
              </div>
              <div className="adm-set-list">
                {list.map((s) => <SettingRow key={s.key} s={s} />)}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}

/** A setting: what it does, its value now, its default, where it comes
 * from, and Change / Reset (administrators). */
function SettingRow({ s }: { s: Setting }) {
  const { t, tf } = useLocale();
  const admin = useIsAdmin();
  const dialogs = useDialogs();
  const { toast } = useToasts();
  const refresh = useRefresh();
  const [busy, run] = useBusy();
  const { words, show, range } = useSettingWords();
  const [name, text] = words(s);
  const [srcLabel, srcTone, srcText] = SOURCES[s.source] || [s.source, "", ""];
  const isDefault = sameValue(s.value, s.default);
  const r = range(s);

  const edit = () => dialogs.open((close) => <SettingDialog s={s} close={close} />);
  const reset = async () => {
    const ok = await dialogs.confirm({
      title: tf("Reset “{name}”?", { name }),
      text: tf("Back to {value}, from the server's environment or built in.", { value: show(s, s.default) || "—" }),
      confirm: t("Reset"),
      tone: "warning",
      icon: RotateCcw,
    });
    if (!ok) return;
    await run(async () => {
      try {
        await api("/settings/" + seg(s.key) + "/reset", { method: "POST" });
        toast(tf("“{name}” is back to its default.", { name }));
        void refresh();
      } catch (e) {
        toast(e instanceof Error ? e.message : String(e), "error");
      }
    });
  };

  const long = s.type === "text" && (s.range?.max_length || 0) > 60;
  let value: ReactNode;
  if (s.type === "bool") {
    value = <Badge kind={s.value ? "success dot" : "dot"}>{show(s, s.value)}</Badge>;
  } else if (s.type === "item") {
    value = s.value ? <ItemValue code={String(s.value)} /> : <span className="adm-set-v faint">{t("The catalogue's")}</span>;
  } else if (s.type === "text") {
    value = long ? null : s.value === "" ? <span className="adm-set-v faint">{t("empty")}</span> : <span className="adm-set-v">{String(s.value)}</span>;
  } else {
    value = <span className="adm-set-v num">{show(s, s.value)}</span>;
  }

  return (
    <div className={"adm-set-row" + (s.source === "portal" ? " mine" : "") + (admin ? "" : " ro")} id={"setting-" + s.key}>
      <div className="adm-set-about">
        <b className="adm-set-name">{name}</b>
        <p className="adm-set-text">{text}</p>
        {long ? (
          s.value === "" ? <span className="adm-set-quote faint">{t("empty")}</span> : <q className="adm-set-quote">{String(s.value)}</q>
        ) : null}
        <div className="adm-set-meta">
          <code>{s.key}</code>
          {r ? <span>{r}</span> : null}
          {isDefault ? null : <span className="adm-set-default">{tf("default {value}", { value: show(s, s.default) || "—" })}</span>}
          {s.source === "portal" && s.updated_by ? (
            <span>{tf("by {name}", { name: s.updated_by })} · <TimeAgo at={s.updated_at} /></span>
          ) : null}
        </div>
      </div>
      <div className="adm-set-value">
        {value}
        {s.source === "default" ? null : <Badge kind={srcTone} title={t(srcText)}>{t(srcLabel)}</Badge>}
      </div>
      {admin ? (
        <div className="adm-set-actions">
          <Btn label={t("Edit")} kind="sm" icon={Pencil} onClick={edit} aria-label={tf("Edit “{name}”", { name })} />
          {s.source === "portal" ? (
            <Btn label={tf("Reset “{name}”", { name })} kind="sm ghost" icon={RotateCcw} iconOnly busy={busy} onClick={() => void reset()} />
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

/** Changing a setting, in a window: the control for its kind, what the
 * value means, its range; Save sends it (it applies at once). */
function SettingDialog({ s, close }: { s: Setting; close: () => void }) {
  const { t, tf, fmtNum } = useLocale();
  const { toast } = useToasts();
  const refresh = useRefresh();
  const uid = useId();
  const formId = useId();
  const { words, show, range, meaning: means, weekday, choiceWord } = useSettingWords();
  const [name, text] = words(s);
  const [draft, setDraft] = useState<string | boolean>(s.type === "bool" ? !!s.value : String(s.value ?? ""));
  const [error, setError] = useState<string | null>(null);
  const [busy, run] = useBusy();
  const r = s.range || {};
  const checked = checkSetting(s, draft);
  const dirty = "value" in checked ? !sameValue(checked.value, s.value) : true;
  const problem = (e: string) =>
    e === "range" ? tf("From {min} to {max}.", { min: fmtNum(r.min ?? 0), max: fmtNum(r.max ?? 0) })
      : e === "number" ? t("A whole number.")
        : e === "time" ? t("A time is needed (HH:MM).")
          : e === "length" ? tf("{n} characters at most.", { n: fmtNum(r.max_length ?? 0) })
            : t("Choose one of the options.");
  const [srcLabel, srcTone] = SOURCES[s.source] || [s.source, ""];

  const save = (e?: FormEvent) => {
    e?.preventDefault();
    if (!dirty) return;
    void run(async () => {
      setError(null);
      if (!("value" in checked)) return setError(problem(checked.error));
      try {
        await api("/settings/" + seg(s.key), { method: "POST", body: { value: checked.value } });
        toast(tf("“{name}” saved.", { name }));
        void refresh();
        close();
      } catch (err) {
        setError(err instanceof Error ? err.message : String(err));
      }
    });
  };

  let control: ReactNode;
  if (s.type === "bool") {
    control = (
      <label className="switch adm-set-switch">
        <input id={uid} type="checkbox" role="switch" checked={!!draft} onChange={(e) => setDraft(e.target.checked)} />
        <span>{draft ? t("On") : t("Off")}</span>
      </label>
    );
  } else if (s.type === "choice") {
    control = <Segmented<string> name={name} value={String(draft)} onChange={setDraft} options={(r.options || []).map((o) => [o, choiceWord(o)])} />;
  } else if (s.key === "cup_weekday") {
    control = (
      <select id={uid} className="select" value={String(draft)} onChange={(e) => setDraft(e.target.value)}>
        {WEEKDAYS.map((d) => <option key={d} value={d}>{weekday(d)}</option>)}
      </select>
    );
  } else if (s.type === "time") {
    control = <input id={uid} className="input adm-set-input" type="time" value={String(draft)} onChange={(e) => setDraft(e.target.value)} />;
  } else if (s.type === "item") {
    control = <ItemSetting value={String(draft)} onChange={setDraft} label={name} />;
  } else if (s.type === "text") {
    const n = charCount(String(draft));
    control = (
      <>
        {(r.max_length || 0) > 60 ? (
          <textarea id={uid} className={"textarea" + ("error" in checked ? " invalid" : "")} rows={3} value={String(draft)} onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) save(); }} />
        ) : (
          <input id={uid} className={"input" + ("error" in checked ? " invalid" : "")} value={String(draft)} onChange={(e) => setDraft(e.target.value)} />
        )}
        {r.max_length ? <span className={"counter adm-set-counter" + (n > r.max_length ? " over" : "")}>{fmtNum(n)} / {fmtNum(r.max_length)}</span> : null}
      </>
    );
  } else {
    control = (
      <input id={uid} className={"input num adm-set-input" + ("error" in checked ? " invalid" : "")} type="number" inputMode="numeric" min={r.min} max={r.max} step={1}
        value={String(draft)} onChange={(e) => setDraft(e.target.value)} />
    );
  }
  const meaning = "value" in checked ? means(s, checked.value) : null;
  const labelled = s.type !== "choice" && s.type !== "item";

  return (
    <Modal title={name} text={text} icon={SlidersHorizontal} onClose={close}
      footer={
        <>
          <Btn label={t("Cancel")} onClick={close} />
          <button type="submit" form={formId} className="btn primary" disabled={!dirty || busy} data-primary>
            {t("Save")}
          </button>
        </>
      }>
      <form id={formId} className="adm-set-form" noValidate onSubmit={save}>
        <dl className="adm-set-now">
          <div>
            <dt>{t("Current value")}</dt>
            <dd>{show(s, s.value) || "—"} <Badge kind={srcTone}>{t(srcLabel)}</Badge></dd>
          </div>
          <div>
            <dt>{t("Default value")}</dt>
            <dd>{show(s, s.default) || "—"}</dd>
          </div>
        </dl>
        <div className="field">
          {labelled ? <label className="label" htmlFor={uid}>{t("New value")}</label> : <span className="label">{t("New value")}</span>}
          {control}
          {meaning ? <span className="hint adm-set-means">= {meaning}</span> : null}
          {range(s) && s.type !== "text" ? <span className="hint">{range(s)}</span> : null}
          {"error" in checked && dirty ? <span className="error-text">{problem(checked.error)}</span> : null}
          {error ? <span className="error-text" role="alert">{error}</span> : null}
        </div>
        {s.source === "env" ? (
          <p className="adm-set-note">
            <Info className="icon" aria-hidden />
            {t("This value comes from an environment variable of the server. A value saved here wins over it until it is reset.")}
          </p>
        ) : null}
        <p className="adm-set-note">
          <Info className="icon" aria-hidden />
          {t("It applies at once, without a restart, and goes in the audit log.")}
        </p>
      </form>
    </Modal>
  );
}

/** An item by its name (the catalogue's, once loaded). */
function ItemValue({ code }: { code: string }) {
  const catalog = useCatalog();
  const item = catalog.data?.catalog.find((i) => i.code === code);
  return <ItemLabel code={code} name={item?.name} rarity={item?.rarity} showCode={false} />;
}

/** VIP's item of the month: one only won (or the catalogue's). */
function ItemSetting({ value, onChange, label }: { value: string; onChange: (v: string) => void; label: string }) {
  const { t } = useLocale();
  const dialogs = useDialogs();
  const catalog = useCatalog();
  const item = catalog.data?.catalog.find((i) => i.code === value);
  const choose = () => {
    const items = (catalog.data?.catalog || []).filter((i) => i.how === "earned" || i.how === "coins").map(fromCatalog);
    dialogs.open((closeIt) => (
      <FormDialog title={label} icon={Gift} wide onClose={closeIt}
        fields={[{ name: "item", type: "custom", value, render: (v, set) => <ItemPicker label={label} items={items} value={String(v)} onChange={(x) => set(String(x))} /> }]}
        submit={t("Choose")}
        onSubmit={async (v) => onChange(String(v.item))} />
    ));
  };
  return (
    <div className="row">
      {value ? <ItemLabel code={value} name={item?.name} rarity={item?.rarity} /> : <span className="faint">{t("The catalogue's")}</span>}
      <Btn label={t("Choose…")} kind="sm" icon={Gift} disabled={!catalog.data} onClick={choose} />
      {value ? <Btn label={t("Use the catalogue's")} kind="sm ghost" onClick={() => onChange("")} /> : null}
    </div>
  );
}
