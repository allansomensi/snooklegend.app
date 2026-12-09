"use client";

import { Ellipsis, EyeOff, Info, Megaphone, MessageSquare, MicOff, Pin, PinOff, Trash2, TriangleAlert, X } from "lucide-react";
import { Fragment, type ReactNode } from "react";
import Link from "@/admin/components/link";
import { useDayLabel } from "@/admin/components/audit";
import { usePlayerActions } from "@/admin/components/player-dialogs";
import { useRefresh } from "@/admin/components/providers";
import { useDialogs } from "@/admin/components/providers/dialogs";
import { useLocale } from "@/admin/components/providers/locale";
import { useToasts } from "@/admin/components/providers/toasts";
import { Avatar, Badge, Btn, Card, DropMenu, Empty, PageHead, Segmented, TimeAgo, Updated, playerHref, useBusy, type MenuItem } from "@/admin/components/ui/bits";
import { Loaded, updatedAt } from "@/admin/components/ui/loaded";
import { api, seg } from "@/admin/lib/api";
import { useApi, useDebouncedParam, useIsAdmin, useQueryParams } from "@/admin/lib/hooks";
import type { ChatLine } from "@/admin/lib/types";
import "@/admin/styles/moderation.css";

/** Which lines show: all, those players still see, or the deleted ones
 * (?deleted=0 hides the deleted lines, ?deleted=only shows only them). */
type Show = "all" | "visible" | "deleted";

/** Lines of one player this close together read as one block. */
const SAME_BLOCK_SECS = 180;

export default function ChatPage() {
  const { t, tf, fmtNum } = useLocale();
  const admin = useIsAdmin();
  const dialogs = useDialogs();
  const { attempt } = useToasts();
  const refresh = useRefresh();
  const [clearing, run] = useBusy();
  const { get, set } = useQueryParams();
  const show: Show = get("deleted") === "0" ? "visible" : get("deleted") === "only" ? "deleted" : "all";
  const [who, setWho] = useDebouncedParam("q");
  const term = get("q").toLowerCase();
  const q = useApi<{ lines: ChatLine[] }>("/chat", { refetchInterval: 10000 });
  const pinned = useApi<{ line: ChatLine | null }>("/chat/pinned", { refetchInterval: 10000 });

  const clear = async () => {
    const ok = await dialogs.confirm({
      title: t("Clear the lounge chat for everyone?"),
      text: t("Every line disappears from the players' screens (the staff keep them for reports)."),
      confirm: t("Clear the chat"),
    });
    if (ok && (await run(() => attempt(() => api("/chat/clear", { method: "POST" }), t("The chat was cleared."))))) void refresh();
  };

  return (
    <div>
      <PageHead title={t("Lounge chat")} sub={t("The latest lines, newest first · refreshes every 10 seconds")}>
        <Updated at={updatedAt(q, pinned)} live onRefresh={() => { void q.refetch(); void pinned.refetch(); }} />
        {admin ? <Btn label={t("Clear the chat")} kind="danger-soft" icon={Trash2} busy={clearing} onClick={() => void clear()} /> : null}
      </PageHead>
      <Loaded queries={[q]}>
        {(d) => {
          const all = d.lines.slice().reverse();
          const deletedCount = all.filter((l) => l.deleted).length;
          const lines = all.filter(
            (l) =>
              (show === "all" || (show === "visible" ? !l.deleted : !!l.deleted)) &&
              (!term || (l.from || "").toLowerCase().includes(term) || (l.text || "").toLowerCase().includes(term)),
          );
          const pin = pinned.data?.line || null;
          const filtered = show !== "all" || !!term;
          return (
            <>
              {/* Nothing to look through: no filters. */}
              <div className={"toolbar" + (!all.length && !filtered ? " hidden" : "")}>
                <input className="input wide" type="search" placeholder={t("Name or words")} aria-label={t("Search the chat")} value={who} onChange={(e) => setWho(e.target.value)} />
                <Segmented<Show>
                  name={t("Lines")}
                  value={show}
                  onChange={(v) => set({ deleted: v === "all" ? null : v === "visible" ? "0" : "only" })}
                  options={[["all", t("All"), all.length], ["visible", t("Visible"), all.length - deletedCount], ["deleted", t("Deleted lines"), deletedCount]]}
                />
                {filtered ? <Btn label={t("Clear the filters")} kind="ghost" icon={X} onClick={() => { setWho(""); set({ q: null, deleted: null }); }} /> : null}
              </div>
              <Card className="mod-chat">
                <PinnedLine line={pin} />
                {lines.length ? (
                  <div className="mod-log" role="log" aria-label={t("Lounge chat")}>
                    {lines.map((l, k) => {
                      const prev = lines[k - 1];
                      const day = dayKey(l.at);
                      const newDay = !prev || dayKey(prev.at) !== day;
                      // The newer line above, by the same player, a moment later: one block.
                      const joined = !newDay && !!prev && prev.kind === "player" && l.kind === "player" && prev.from === l.from && prev.at - l.at < SAME_BLOCK_SECS;
                      return (
                        <Fragment key={l.id}>
                          {newDay ? <DayLine at={l.at} /> : null}
                          <Line l={l} pinned={pin?.id === l.id} joined={joined} term={term} />
                        </Fragment>
                      );
                    })}
                  </div>
                ) : (
                  <Empty
                    icon={MessageSquare}
                    title={all.length ? t("No line matches.") : t("Nothing said yet")}
                    text={all.length ? (show === "deleted" && !term ? t("No line was deleted.") : t("Try other words or another filter.")) : t("The lounge chat is quiet.")}
                  />
                )}
                {all.length ? (
                  <div className="pager">
                    <span>{filtered ? tf("{shown} of {total} lines", { shown: fmtNum(lines.length), total: fmtNum(all.length) }) : tf("{n} lines kept", { n: fmtNum(all.length) })}</span>
                    {deletedCount ? <span className="faint">{tf("{n} deleted", { n: fmtNum(deletedCount) })}</span> : null}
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

const dayKey = (at: number) => new Date(at * 1000).toDateString();

/** "Today", "Yesterday" or the date, between the lines of two days. */
function DayLine({ at }: { at: number }) {
  const label = useDayLabel()(at);
  return (
    <h3 className="mod-day">
      <span>{label}</span>
    </h3>
  );
}

/** Where the words searched for are, marked. */
function marked(text: string, term: string): ReactNode {
  if (!term) return text;
  const lower = text.toLowerCase();
  const out: ReactNode[] = [];
  let at = 0;
  for (let k = lower.indexOf(term); k >= 0; k = lower.indexOf(term, at)) {
    out.push(text.slice(at, k), <mark key={k} className="mod-mark">{text.slice(k, k + term.length)}</mark>);
    at = k + term.length;
  }
  out.push(text.slice(at));
  return out;
}

/** A line's text with the players it names ("@ana") lit, each a link. */
function LineText({ l, term = "" }: { l: ChatLine; term?: string }) {
  const names = new Map((l.mentions || []).map((n) => [n.toLowerCase(), n]));
  if (!names.size) return <span className="mod-text">{marked(l.text, term)}</span>;
  const parts: ReactNode[] = [];
  let last = 0;
  for (const m of l.text.matchAll(/@([A-Za-z0-9_]{3,16})/g)) {
    const real = names.get(m[1].toLowerCase());
    if (!real) continue;
    parts.push(<Fragment key={"t" + m.index}>{marked(l.text.slice(last, m.index), term)}</Fragment>);
    parts.push(<Link key={m.index} className="mod-mention" href={playerHref(real)}>@{m[1]}</Link>);
    last = m.index + m[0].length;
  }
  parts.push(<Fragment key="end">{marked(l.text.slice(last), term)}</Fragment>);
  return <span className="mod-text">{parts}</span>;
}

/** The line pinned at the top of the lounge's chat, for everyone. */
function PinnedLine({ line }: { line: ChatLine | null }) {
  const { t } = useLocale();
  const { attempt } = useToasts();
  const refresh = useRefresh();
  const dialogs = useDialogs();
  const [busy, run] = useBusy();
  if (!line) return null;
  const unpin = async () => {
    const ok = await dialogs.confirm({ title: t("Take the pinned line down?"), text: t("It stays in the chat, no longer at the top."), confirm: t("Unpin"), tone: "warning" });
    if (ok && (await run(() => attempt(() => api("/chat/unpin", { method: "POST" }), t("Line unpinned."))))) void refresh();
  };
  return (
    <div className="mod-pinned" role="note" aria-label={t("Pinned line")}>
      <span className="mod-pinned-icon" aria-hidden>
        <Pin className="icon" />
      </span>
      <div className="mod-pinned-main">
        <span className="mod-pinned-hint">
          {t("Pinned at the top of the lounge's chat for everyone")}
          <span className="mod-pinned-when">
            {" · "}
            <TimeAgo at={line.at} />
          </span>
        </span>
        <span>
          <b>{line.from}</b> <LineText l={line} />
        </span>
      </div>
      <Btn label={t("Unpin")} kind="sm" icon={PinOff} busy={busy} onClick={() => void unpin()} />
    </div>
  );
}

function Line({ l, pinned, joined, term }: { l: ChatLine; pinned: boolean; joined: boolean; term: string }) {
  const { t, fmtClock, fmtDate } = useLocale();
  const admin = useIsAdmin();
  const dialogs = useDialogs();
  const actions = usePlayerActions();
  const { attempt } = useToasts();
  const refresh = useRefresh();
  const player = l.kind === "player";
  const person = { username: l.from, online: true };
  const DELETED: Record<string, [string, string]> = {
    author: [t("Deleted by the author"), ""],
    staff: [t("Deleted by the staff"), "warning"],
    removed: [t("Removed without a trace"), "danger"],
  };

  const del = async (silent: boolean) => {
    const ok = await dialogs.confirm({
      title: silent ? t("Remove this line without a trace?") : t("Delete this line?"),
      text: silent ? t("It disappears for everyone, with no sign it was there.") : t("Players see that the staff deleted it."),
      confirm: silent ? t("Remove") : t("Delete"),
      details: (
        <div className="preview-box">
          <b>{l.from}: </b>
          {l.text}
        </div>
      ),
    });
    if (ok && (await attempt(() => api("/chat/" + seg(l.id) + "/delete", { method: "POST", body: { silent } }), silent ? t("Line removed.") : t("Line deleted.")))) {
      void refresh();
    }
  };

  const pin = async () => {
    const ok = await dialogs.confirm({
      title: t("Pin this line at the top of the chat?"),
      text: t("Every player in the lounge sees it above the chat until it is unpinned or deleted. It replaces the line pinned before."),
      confirm: t("Pin"),
      tone: "info",
      icon: Pin,
      details: <div className="preview-box"><b>{l.from}: </b>{l.text}</div>,
    });
    if (ok && (await attempt(() => api("/chat/" + seg(l.id) + "/pin", { method: "POST" }), t("Line pinned.")))) void refresh();
  };

  const tools: MenuItem[] = player
    ? [
        ...(!l.deleted && !pinned ? [{ label: t("Pin at the top"), icon: Pin, onSelect: () => void pin() }] : []),
        ...(!l.deleted ? [{ label: t("Delete"), icon: Trash2, onSelect: () => void del(false) }] : []),
        ...(admin && l.deleted !== "removed" ? [{ label: t("Remove without a trace"), icon: EyeOff, danger: true, onSelect: () => void del(true) }] : []),
        { label: t("Warn"), icon: TriangleAlert, onSelect: () => actions.note(person, "warning", () => {}) },
        { label: t("Mute"), icon: MicOff, onSelect: () => actions.mute(person, () => {}) },
      ]
    : [];
  const deleted = l.deleted ? DELETED[l.deleted] || [l.deleted, ""] : null;
  const kind = player ? "" : l.kind === "announcement" ? " announcement" : " system";

  return (
    <div className={"mod-line" + kind + (l.deleted ? " deleted" : "") + (pinned ? " pinned" : "") + (joined ? " joined" : "")}>
      <time className="mod-time" dateTime={new Date(l.at * 1000).toISOString()} title={fmtDate(l.at)}>
        {fmtClock(l.at)}
      </time>
      <span className="mod-line-mark" aria-hidden>
        {joined ? null : player ? (
          <Avatar name={l.from} size="sm" />
        ) : (
          <span className="mod-line-icon">{l.kind === "announcement" ? <Megaphone className="icon" /> : <Info className="icon" />}</span>
        )}
      </span>
      <div className="mod-line-body">
        {joined ? null : (
          <div className="mod-line-head">
            {player ? (
              <Link className={"mod-from" + (l.admin ? " staff" : "")} href={playerHref(l.from)}>{marked(l.from, term)}</Link>
            ) : (
              <b className="mod-from">{l.from}</b>
            )}
            {l.admin ? <Badge kind="danger">{t("Staff")}</Badge> : null}
            {l.kind === "announcement" ? <Badge kind="accent" icon={Megaphone}>{t("Announcement")}</Badge> : null}
            <time className="mod-head-time" dateTime={new Date(l.at * 1000).toISOString()}>{fmtClock(l.at)}</time>
          </div>
        )}
        <div className="mod-line-text">
          <LineText l={l} term={term} />
          {pinned ? <Badge kind="accent" icon={Pin}>{t("Pinned")}</Badge> : null}
          {deleted ? <Badge kind={deleted[1]} icon={deleted[1] === "danger" ? EyeOff : Trash2}>{deleted[0]}</Badge> : null}
        </div>
      </div>
      {tools.length ? (
        <div className="mod-line-tools">
          {/* A mouse: the buttons when over the line (or the keyboard in it). */}
          <div className="mod-tools-row" role="group" aria-label={t("Actions")}>
            {tools.map((it) => (
              <Btn key={it.label} label={it.label} kind={"sm ghost" + (it.danger ? " mod-danger" : "")} icon={it.icon} iconOnly onClick={it.onSelect} />
            ))}
          </div>
          {/* A finger: one button, the actions in a menu. */}
          <span className="mod-tools-menu">
            <DropMenu
              trigger={
                <button type="button" className="btn sm ghost icon-only" aria-label={t("Actions")} title={t("Actions")}>
                  <Ellipsis className="icon" aria-hidden />
                </button>
              }
              items={tools}
            />
          </span>
        </div>
      ) : (
        <span />
      )}
    </div>
  );
}
