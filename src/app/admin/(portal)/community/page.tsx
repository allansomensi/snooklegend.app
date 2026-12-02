"use client";

import { Eye, Hand, Megaphone, MessageSquareText, Pin, PinOff, Send, Trash2, Users } from "lucide-react";
import { useId, useState, type ReactNode } from "react";
import { useRefresh } from "@/admin/components/providers";
import { useDialogs } from "@/admin/components/providers/dialogs";
import { useLocale } from "@/admin/components/providers/locale";
import { useToasts } from "@/admin/components/providers/toasts";
import {
  Badge, Btn, Card, CardHead, DataTable, Empty, PageHead, PersonLink, Segmented, Spinner, TimeAgo, Updated, useBusy,
} from "@/admin/components/ui/bits";
import { Loaded, updatedAt } from "@/admin/components/ui/loaded";
import { Modal } from "@/admin/components/ui/modal";
import { msg } from "@/admin/i18n";
import { api, seg } from "@/admin/lib/api";
import { charCount, oneLine } from "@/admin/lib/format";
import { useApi, useIsAdmin } from "@/admin/lib/hooks";
import type { AuditEntry, BoardNote, Overview, Seek } from "@/admin/lib/types";
import "@/admin/styles/ops.css";

type Kind = BoardNote["kind"];
const NOTE_KINDS: [Kind, string][] = [["notice", msg("Notice")], ["event", msg("Event")], ["rule", msg("Rule")]];
const NOTE_BUTTONS: [string, string][] = [["", msg("No button")], ["tournaments", msg("Tournaments")], ["shop", msg("Shop")], ["vip", msg("VIP")], ["missions", msg("Missions")]];
const kindName = (k: string) => NOTE_KINDS.find(([v]) => v === k)?.[1] || k;
const buttonName = (b: string) => NOTE_BUTTONS.find(([v]) => v === b)?.[1] || b;
const KIND_TONE: Record<string, string> = { notice: "accent", event: "success", rule: "info" };

export default function CommunityPage() {
  const { t } = useLocale();
  const dialogs = useDialogs();
  const overview = useApi<Overview>("/overview");
  const board = useApi<{ notes: BoardNote[] }>("/board");
  const seeks = useApi<{ notes: Seek[] }>("/seeks", { refetchInterval: 30000 });
  const sent = useApi<{ entries: AuditEntry[] }>("/audit?action=announce");
  const announce = () => dialogs.open((close) => <AnnounceDialog onClose={close} />);
  const putUp = () => dialogs.open((close) => <NoteDialog onClose={close} />);
  return (
    <div>
      <PageHead title={t("Board & announcements")} sub={t("What players read in the lounge: the board, announcements and the welcome message")}>
        <Updated at={updatedAt(board, seeks)} onRefresh={() => { void board.refetch(); void seeks.refetch(); void sent.refetch(); void overview.refetch(); }} />
        <Btn label={t("Send an announcement")} icon={Megaphone} onClick={announce} />
        <Btn label={t("Put up a note")} kind="primary" icon={Pin} onClick={putUp} />
      </PageHead>
      <div className="grid-main-side">
        <Loaded queries={[board]}>{(b) => <BoardNotes notes={b.notes} onNew={putUp} />}</Loaded>
        <div className="stack">
          <Loaded queries={[overview]}>{(o) => <WelcomeMessage key={o.motd} motd={o.motd} />}</Loaded>
          <Loaded queries={[sent]}>{(s) => <SentLately entries={s.entries} onNew={announce} />}</Loaded>
        </div>
      </div>
      <section className="section">
        <Loaded queries={[seeks]}>{(s) => <Seeks notes={s.notes} />}</Loaded>
      </section>
    </div>
  );
}

function Counter({ n, max }: { n: number; max: number }) {
  const { fmtNum } = useLocale();
  return <span className={"counter" + (n > max ? " over" : "")}>{fmtNum(n)} / {fmtNum(max)}</span>;
}

/** A message to everyone in the lounge, now (the lounge chat, highlighted). */
function AnnounceDialog({ onClose }: { onClose: () => void }) {
  const { t } = useLocale();
  const id = useId();
  const { attempt } = useToasts();
  const refresh = useRefresh();
  const [text, setText] = useState("");
  const [bad, setBad] = useState(false);
  const [busy, run] = useBusy();
  const line = oneLine(text).trim();
  const send = async () => {
    if (!line) {
      setBad(true);
      document.getElementById(id)?.focus();
      return;
    }
    if (await run(() => attempt(() => api("/announce", { method: "POST", body: { text: line } }), t("Announcement sent.")))) {
      void refresh();
      onClose();
    }
  };
  return (
    <Modal title={t("Send an announcement")} text={t("Everyone in the lounge sees it in the chat, highlighted.")} icon={Megaphone} tone="info" onClose={onClose}
      footer={
        <>
          <button type="button" className="btn" onClick={onClose}>{t("Cancel")}</button>
          <button type="button" data-primary className="btn primary" disabled={busy} onClick={() => void send()}>
            {busy ? <Spinner /> : <Send className="icon" aria-hidden />}
            {t("Send to the lounge")}
          </button>
        </>
      }>
      <div className="field">
        <label className="label" htmlFor={id}>
          <span>{t("Message")}</span>
          <Counter n={charCount(text)} max={200} />
        </label>
        <textarea id={id} className={"textarea" + (bad && !line ? " invalid" : "")} rows={3} maxLength={200} placeholder={t("A message to everyone in the lounge, now")} value={text}
          aria-invalid={(bad && !line) || undefined}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); void send(); } }} />
        <div className={bad && !line ? "error-text" : "hint"}>{bad && !line ? t("Write a message.") : t("Sent at once; it can't be taken back. Ctrl+Enter sends.")}</div>
      </div>
      <div className="ops-preview" aria-live="polite">
        <span className="ops-preview-label"><Eye className="icon" aria-hidden />{t("In the lounge chat")}</span>
        <div className="ops-chat-line">
          <Megaphone className="icon" aria-hidden />
          <span>{line || <span className="faint">{t("The announcement shows here as players see it.")}</span>}</span>
        </div>
      </div>
    </Modal>
  );
}

function SentLately({ entries, onNew }: { entries: AuditEntry[]; onNew: () => void }) {
  const { t, tf } = useLocale();
  return (
    <Card>
      <CardHead title={t("Announcements sent lately")} icon={Megaphone} />
      {entries.length ? (
        <div className="mini-list">
          {entries.slice(0, 6).map((e) => (
            <div key={e.id} className="mi ops-sent">
              <div className="mi-main">
                <span className="ops-sent-text">{e.details}</span>
                <span className="mi-sub">{tf("by {name}", { name: e.staff })} · <TimeAgo at={e.at} /></span>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="empty-state compact ops-empty">
          <div className="empty-icon"><Megaphone className="icon" aria-hidden /></div>
          <b>{t("No announcements yet")}</b>
          <span>{t("An announcement reaches everyone in the lounge at once.")}</span>
          <div className="ops-empty-action"><Btn label={t("Send an announcement")} kind="sm" icon={Megaphone} onClick={onNew} /></div>
        </div>
      )}
    </Card>
  );
}

function WelcomeMessage({ motd }: { motd: string }) {
  const { t, fmtNum } = useLocale();
  const id = useId();
  const admin = useIsAdmin();
  const { attempt } = useToasts();
  const refresh = useRefresh();
  const [text, setText] = useState(motd);
  const [busy, run] = useBusy();
  const save = async () => {
    if (await run(() => attempt(() => api("/motd", { method: "POST", body: { text } }), t("Welcome message saved.")))) void refresh();
  };
  return (
    <Card>
      <CardHead title={t("Welcome message")} sub={t("Shown to everyone who signs in · until the server restarts")} icon={Hand} />
      <div className="card-body stack tight">
        {admin ? (
          <div className="field">
            <label className="label" htmlFor={id}>
              <span>{t("Message")}</span>
              <span className={"counter" + (charCount(text) > 300 ? " over" : "")}>{fmtNum(charCount(text))} / 300</span>
            </label>
            {/* One line, as players see it: Enter saves; a pasted line break is a space. */}
            <textarea id={id} className="textarea" rows={3} maxLength={300} value={text} aria-describedby={id + "-h"}
              onChange={(e) => setText(e.target.value.replace(/\r?\n/g, " "))}
              onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); if (text !== motd) void save(); } }} />
            <div className="hint" id={id + "-h"}>{t("Enter saves.")}</div>
          </div>
        ) : (
          <div className="ops-preview">
            <span className="ops-preview-label"><Eye className="icon" aria-hidden />{t("Players see")}</span>
            <span>{motd || <span className="faint">{t("No welcome message")}</span>}</span>
          </div>
        )}
      </div>
      {admin ? (
        <div className="card-foot">
          {text !== motd ? <Btn label={t("Undo")} kind="ghost" onClick={() => setText(motd)} /> : null}
          <Btn label={t("Save")} kind="primary" busy={busy} disabled={text === motd} onClick={() => void save()} />
        </div>
      ) : null}
    </Card>
  );
}

/** A note as players see it on the lounge's board. */
function NoteView({ kind, text, pinned, button, children }: { kind: Kind | string; text: ReactNode; pinned?: boolean; button?: string | null; children?: ReactNode }) {
  const { t } = useLocale();
  return (
    <div className={"board-note ops-note " + kind}>
      <div className="bn-meta">
        <span className={"ops-note-kind " + (KIND_TONE[kind] || "")}>{t(kindName(kind))}</span>
        {pinned ? <Badge kind="accent" icon={Pin}>{t("Pinned")}</Badge> : null}
      </div>
      <div className="bn-text">{text}</div>
      {button ? <span className="btn sm bn-button" aria-hidden>{t(buttonName(button))}</span> : null}
      {children}
    </div>
  );
}

function NoteDialog({ onClose }: { onClose: () => void }) {
  const { t, tf, tn } = useLocale();
  const id = useId();
  const { attempt } = useToasts();
  const refresh = useRefresh();
  const [text, setText] = useState("");
  const [kind, setKind] = useState<Kind>("notice");
  const [button, setButton] = useState("");
  const [days, setDays] = useState("");
  const [pinned, setPinned] = useState(false);
  const [bad, setBad] = useState(false);
  const [busy, run] = useBusy();
  const preview = oneLine(text);
  const put = async () => {
    const line = preview.trim();
    if (!line) {
      setBad(true);
      document.getElementById(id)?.focus();
      return;
    }
    const body = { text: line, days: days ? Number(days) : null, kind, action: button || null, pinned };
    if (await run(() => attempt(() => api("/board", { method: "POST", body }), t("On the board.")))) {
      void refresh();
      onClose();
    }
  };
  const empty = bad && !preview.trim();
  return (
    <Modal title={t("Put up a note")} text={t("Notes stay on the lounge's board for everyone, until they expire or are taken down.")} icon={Pin} wide onClose={onClose}
      footer={
        <>
          <button type="button" className="btn" onClick={onClose}>{t("Cancel")}</button>
          <button type="button" data-primary className="btn primary" disabled={busy} onClick={() => void put()}>
            {busy ? <Spinner /> : <Pin className="icon" aria-hidden />}
            {t("Put on the board")}
          </button>
        </>
      }>
      <div className="field">
        <label className="label" htmlFor={id}>
          <span>{t("Note")}</span>
          <Counter n={charCount(text)} max={400} />
        </label>
        <textarea id={id} className={"textarea" + (empty ? " invalid" : "")} rows={4} maxLength={400} placeholder={t("A note that stays on the lounge's board: an event, a rule, news")}
          aria-invalid={empty || undefined} value={text} onChange={(e) => setText(e.target.value)} />
        {empty ? <div className="error-text">{t("Write a note.")}</div> : <div className="hint">{t("Players see it as written (in one language).")}</div>}
      </div>
      <div className="grid-2">
        <div className="field">
          <span className="label">{t("Kind of note")}</span>
          <Segmented<Kind> name={t("Kind of note")} value={kind} onChange={setKind} options={NOTE_KINDS.map(([v, l]) => [v, t(l)])} />
        </div>
        <div className="field">
          <label className="label" htmlFor={id + "-b"}>{t("Button")}</label>
          <select id={id + "-b"} className="select" value={button} onChange={(e) => setButton(e.target.value)}>
            {NOTE_BUTTONS.map(([v, l]) => (
              <option key={v} value={v}>{v ? tf("Button: {name}", { name: t(l) }) : t(l)}</option>
            ))}
          </select>
        </div>
      </div>
      <div className="grid-2">
        <div className="field">
          <label className="label" htmlFor={id + "-d"}>{t("Up for")}</label>
          <select id={id + "-d"} className="select" value={days} onChange={(e) => setDays(e.target.value)}>
            <option value="">{t("Until taken down")}</option>
            {[1, 3, 7, 14, 30].map((d) => (
              <option key={d} value={String(d)}>{tn(d, "{n} day", "{n} days")}</option>
            ))}
          </select>
        </div>
        <div className="field">
          <span className="label">{t("Place")}</span>
          <label className="check ops-check-box">
            <input type="checkbox" checked={pinned} onChange={(e) => setPinned(e.target.checked)} />
            {t("Pinned at the top")}
          </label>
        </div>
      </div>
      <div className="ops-preview" aria-live="polite">
        <span className="ops-preview-label"><Eye className="icon" aria-hidden />{t("On the board")}</span>
        <NoteView kind={kind} pinned={pinned} button={button} text={preview.trim() || <span className="faint">{t("The note shows here as players see it.")}</span>} />
      </div>
    </Modal>
  );
}

function BoardNotes({ notes, onNew }: { notes: BoardNote[]; onNew: () => void }) {
  const { t, tf, tn, fmtDate } = useLocale();
  const dialogs = useDialogs();
  const { attempt } = useToasts();
  const refresh = useRefresh();
  const takeDown = async (n: BoardNote) => {
    const ok = await dialogs.confirm({ title: t("Take this note down?"), confirm: t("Take down"), details: <div className="preview-box">{n.text}</div> });
    if (ok && (await attempt(() => api("/board/" + seg(n.id), { method: "DELETE" }), t("Taken down.")))) void refresh();
  };
  // Pinned first, then the newest.
  const sorted = [...notes].sort((a, b) => Number(!!b.pinned) - Number(!!a.pinned) || b.created_at - a.created_at);
  const pinned = notes.filter((n) => n.pinned).length;
  return (
    <Card>
      <CardHead title={t("On the board now")} icon={MessageSquareText}
        sub={notes.length ? tn(notes.length, "{n} note", "{n} notes") + (pinned ? " · " + tn(pinned, "{n} is pinned", "{n} are pinned") : "") : t("What players read in the lounge")} />
      {notes.length ? (
        <div className="card-body ops-notes">
          {sorted.map((n) => (
            <NoteView key={n.id} kind={n.kind} text={n.text} pinned={n.pinned} button={n.action}>
              <div className="ops-note-foot">
                <span>
                  {tf("by {name}", { name: n.author || "?" })} · <TimeAgo at={n.created_at} />
                  {" · "}
                  {n.expires_at ? <span title={fmtDate(n.expires_at)}>{tf("until {when}", { when: fmtDate(n.expires_at) })}</span> : t("until taken down")}
                </span>
                <Btn label={t("Take down")} kind="sm ghost" icon={n.pinned ? PinOff : Trash2} onClick={() => void takeDown(n)} />
              </div>
            </NoteView>
          ))}
        </div>
      ) : (
        <div className="empty-state ops-empty">
          <div className="empty-icon"><Pin className="icon" aria-hidden /></div>
          <b>{t("The board is empty")}</b>
          <span>{t("Notes put here stay in the lounge for everyone.")}</span>
          <div className="ops-empty-action"><Btn label={t("Put up a note")} kind="sm" icon={Pin} onClick={onNew} /></div>
        </div>
      )}
    </Card>
  );
}

function Seeks({ notes }: { notes: Seek[] }) {
  const { t, tf } = useLocale();
  const dialogs = useDialogs();
  const { attempt } = useToasts();
  const refresh = useRefresh();
  const remove = async (n: Seek) => {
    const ok = await dialogs.confirm({ title: tf("Remove {name}'s note?", { name: n.username }), confirm: t("Remove") });
    if (ok && (await attempt(() => api("/seeks/" + seg(n.username), { method: "DELETE" }), t("Removed.")))) void refresh();
  };
  return (
    <Card>
      <CardHead title={t("Looking for a game")} sub={t("Players' notes, up while they are online")} icon={Users} />
      {notes.length ? (
        <DataTable headers={[t("Player"), t("Note"), t("Game"), t("Posted"), ""]}>
          {notes.map((n) => (
            <tr key={n.username}>
              <td><PersonLink name={n.username} /></td>
              <td className="wrap">{n.text || <span className="faint">{t("(no message)")}</span>}</td>
              <td>{n.rated ? <Badge kind="accent">{t("Rated")}</Badge> : <Badge>{t("Casual")}</Badge>}</td>
              <td className="nowrap"><TimeAgo at={n.at} /></td>
              <td className="actions-cell">
                <Btn label={t("Remove")} kind="sm ghost" icon={Trash2} onClick={() => void remove(n)} />
              </td>
            </tr>
          ))}
        </DataTable>
      ) : (
        <Empty icon={Users} title={t("Nobody is looking for a game")} text={t("Players online can put up a note asking for a game; it shows here.")} compact />
      )}
    </Card>
  );
}
