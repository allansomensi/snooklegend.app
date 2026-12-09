"use client";

import { Ban, Check, ChevronRight, CircleCheck, CircleSlash, Download, Film, Flag, Info, ListOrdered, MicOff, Play, Radio, TriangleAlert, Undo2 } from "lucide-react";
import Link from "@/admin/components/link";
import { useRouter } from "@/admin/lib/navigation";
import { useState, type ReactNode } from "react";
import { api, seg } from "@/admin/lib/api";
import { downloadReplay } from "@/admin/lib/download";
import { oneLine } from "@/admin/lib/format";
import { useIsAdmin, useMe } from "@/admin/lib/hooks";
import type { Report } from "@/admin/lib/types";
import { usePlayerActions } from "./player-dialogs";
import { useRefresh } from "./providers";
import { useLocale } from "./providers/locale";
import { useToasts } from "./providers/toasts";
import { useViewer } from "./providers/viewer";
import { ReasonBadge } from "./report-reason";
import { Avatar, Badge, Btn, RulesBadge, TimeAgo, playerHref } from "./ui/bits";
import "@/admin/styles/moderation.css";

/** A translated text with a node where its `{name}` is. */
function withName(text: string, node: ReactNode) {
  const [before, after = ""] = text.split("{name}");
  return (
    <>
      {before}
      {node}
      {after}
    </>
  );
}

/** A report, with the game it is about and, while open, the answers:
 * a sanction (which closes it with what was done), dismiss or close.
 * `about`: how many reports in the list are about the same player;
 * `onPlayer`: filters the list by a player (the reports page). */
export function ReportCard({ r, compact = false, about = 0, onPlayer }: { r: Report; compact?: boolean; about?: number; onPlayer?: (name: string) => void }) {
  const { t, tf, tn } = useLocale();
  const me = useMe();
  const admin = useIsAdmin();
  const router = useRouter();
  const actions = usePlayerActions();
  const { attempt } = useToasts();
  const refresh = useRefresh();
  const [note, setNote] = useState("");
  const [sending, setSending] = useState(false);
  const open = r.status === 0;
  const target = { username: r.target, online: false };

  const resolve = async (status: "actioned" | "dismissed" | "open", text?: string) => {
    // One answer at a time: the buttons are off while it is sent.
    if (sending) return;
    setSending(true);
    try {
      const ok = await attempt(
        () => api("/reports/" + seg(r.id), { method: "POST", body: { status, note: oneLine(text ?? note) } }),
        status === "dismissed" ? t("Report dismissed.") : status === "open" ? t("Report reopened.") : t("Report closed."),
      );
      if (ok) {
        setNote("");
        void refresh();
      }
    } finally {
      setSending(false);
    }
  };
  const after = (what: string) => void resolve("actioned", [what, note].filter(Boolean).join(" · "));

  // About oneself: a moderator leaves it to an administrator; an
  // administrator closes it or dismisses it (no sanctions on oneself).
  const aboutMe = String(r.target || "").toLowerCase() === me.username.toLowerCase();
  const mayAnswer = !aboutMe || admin;
  const nameLink = (name: string, cls = "") => (
    <Link className={("mod-name " + cls).trim()} href={playerHref(name)}>
      {name}
    </Link>
  );
  const meta = (
    <>
      <span aria-hidden>·</span>
      <TimeAgo at={r.created_at} />
      <span aria-hidden>·</span>
      <span className="mono">#{r.id}</span>
    </>
  );

  return (
    <article className={"card mod-report" + (open ? "" : " closed") + (compact ? " compact" : "")} aria-label={tf("Report #{id}", { id: r.id })}>
      <header className="mod-report-head">
        {compact ? (
          <div className="mod-who-sub">
            <ReasonBadge reason={r.reason} />
            <span>{withName(t("Reported by {name}"), nameLink(r.reporter))}</span>
            {meta}
          </div>
        ) : (
          <div className="mod-who">
            <Avatar name={r.target} />
            <div className="mod-who-text">
              <div className="mod-who-line">
                {nameLink(r.target, "mod-target")}
                {about > 1 ? (
                  onPlayer ? (
                    <button type="button" className="badge danger mod-about" onClick={() => onPlayer(r.target)} title={tf("Reports about {name}", { name: r.target })}>
                      <Flag className="icon" aria-hidden />
                      {tn(about, "{n} report about them", "{n} reports about them")}
                    </button>
                  ) : (
                    <Badge kind="danger" icon={Flag}>{tn(about, "{n} report about them", "{n} reports about them")}</Badge>
                  )
                ) : null}
              </div>
              <div className="mod-who-sub">
                <span>{withName(t("Reported by {name}"), nameLink(r.reporter))}</span>
                {meta}
              </div>
            </div>
            <span className="mod-reason">
              <ReasonBadge reason={r.reason} />
            </span>
          </div>
        )}
      </header>

      <div className="mod-report-body">
        {r.details ? <p className="mod-details">{r.details}</p> : null}
        <GameBlock r={r} />
        {r.context ? <ChatContext text={r.context} target={r.target} /> : null}
      </div>

      {open && !compact && !mayAnswer ? (
        <div className="mod-report-foot mod-note-line">
          <Info className="icon" aria-hidden />
          {t("An administrator answers reports about you.")}
        </div>
      ) : null}
      {open && !compact && mayAnswer ? (
        <div className="mod-report-foot mod-resolve">
          <input
            className="input mod-note"
            placeholder={t("A note on what was done (optional)")}
            maxLength={300}
            aria-label={t("Note")}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.nativeEvent.isComposing) {
                e.preventDefault();
                void resolve("actioned");
              }
            }}
          />
          <div className="mod-answers">
            {aboutMe ? null : (
              <div className="mod-sanctions" role="group" aria-label={t("Sanctions")}>
                <Btn label={t("Warn")} kind="sm" icon={TriangleAlert} disabled={sending} onClick={() => actions.note(target, "warning", () => after(t("Warned")))} />
                <Btn label={t("Mute")} kind="sm" icon={MicOff} disabled={sending} onClick={() => actions.mute(target, (time) => after(tf("Muted for {time}", { time })))} />
                <Btn label={t("Ban")} kind="sm danger-soft" icon={Ban} disabled={sending} onClick={() => actions.ban(target, (time) => after(tf("Banned ({time})", { time })))} />
              </div>
            )}
            <div className="mod-outcome">
              <Btn label={t("Dismiss")} kind="sm" disabled={sending} onClick={() => void resolve("dismissed")} />
              <Btn label={t("Close: action taken")} kind="sm primary" icon={Check} busy={sending} onClick={() => void resolve("actioned")} />
            </div>
          </div>
        </div>
      ) : null}
      {open && compact ? (
        <div className="row">
          <Btn label={t("Open in reports")} kind="sm" icon={ChevronRight} onClick={() => router.push("/admin/reports?q=" + encodeURIComponent(r.target))} />
        </div>
      ) : null}
      {!open ? (
        <div className={"mod-resolved" + (compact ? "" : " mod-report-foot")}>
          <Badge kind={r.status === 1 ? "success" : ""} icon={r.status === 1 ? CircleCheck : CircleSlash}>
            {r.status === 1 ? t("Action taken") : t("Dismissed")}
          </Badge>
          <span className="muted">{tf("by {name}", { name: r.resolved_by || "?" })}</span>
          {r.resolution ? <span className="mod-resolution">{r.resolution}</span> : null}
          {compact || !mayAnswer ? null : (
            <Btn label={t("Reopen")} kind="sm ghost" icon={Undo2} busy={sending} className="mod-reopen" onClick={() => void resolve("open", "")} />
          )}
        </div>
      ) : null}
    </article>
  );
}

/** The chat the server kept with a report: the reported player's last
 * lines in the lounge, then their game's chat ("[lounge] name: text"). */
function ChatContext({ text, target }: { text: string; target: string }) {
  const { t, tn } = useLocale();
  const lines = text.split("\n").filter((l) => l.trim());
  const who = target.toLowerCase();
  return (
    <details className="mod-context">
      <summary>
        <ChevronRight className="icon mod-chev" aria-hidden />
        <span>{t("The chat before the report")}</span>
        <span className="mod-count">{tn(lines.length, "{n} line", "{n} lines")}</span>
      </summary>
      <ol className="mod-context-lines">
        {lines.map((line, k) => {
          const m = line.match(/^\[(lounge|match)\] ([^:]+): ?(.*)$/);
          if (!m) return <li key={k} className="raw">{line}</li>;
          const mine = m[2].toLowerCase() === who;
          return (
            <li key={k} className={mine ? "target" : ""}>
              <span className="mod-where">{m[1] === "match" ? t("Game") : t("Lounge")}</span>
              <span className="mod-line-text">
                <b>{m[2]}</b> {m[3]}
              </span>
            </li>
          );
        })}
      </ol>
    </details>
  );
}

/** The game that came with a report. */
function GameBlock({ r }: { r: Report }) {
  const { t, tf, tn, ago } = useLocale();
  const viewer = useViewer();
  const { attempt } = useToasts();
  const g = r.game;
  if (!g || g.kind === "gone") {
    return (
      <div className="mod-game none">
        <Film className="icon" aria-hidden />
        <span>
          {!g ? t("No game between them in the 24 hours before the report.") : t("They were playing when it was sent, but that game was never stored (the server restarted).")}
        </span>
      </div>
    );
  }
  const live = g.kind === "live";
  const when = live ? (g.finished ? t("just ended") : t("in progress when reported")) : tf("ended {when}", { when: ago(g.at) });
  return (
    <div className={"mod-game" + (live ? " live" : "")}>
      <span className="mod-game-icon" aria-hidden>
        {live ? <Radio className="icon" /> : <Film className="icon" />}
      </span>
      <div className="mod-game-main">
        <b className="ellipsis">
          {(live ? t("Game in progress") : t("The game")) + ": " + g.players[0] + " × " + g.players[1]}
        </b>
        <span className="mod-game-meta">
          <RulesBadge rules={g.rules} />
          <span>{[when, g.rated ? t("rated") : t("casual"), tn(g.shots, "{n} stroke", "{n} strokes")].join(" · ")}</span>
        </span>
      </div>
      <div className="mod-game-actions">
        <Btn label={live ? t("Watch so far") : t("Watch")} kind="sm primary" icon={Play}
          onClick={() => viewer.open(live ? "/live/" + g.id + "/view" : "/replay/" + g.id + "/view")} />
        {live ? null : (
          <Link className="btn sm" href={"/admin/matches/" + g.id}>
            <ListOrdered className="icon" aria-hidden />
            {t("Shot by shot")}
          </Link>
        )}
        {live ? null : <Btn label={t("Download")} kind="sm ghost" icon={Download} iconOnly onClick={() => void attempt(() => downloadReplay(g.id))} />}
      </div>
    </div>
  );
}
