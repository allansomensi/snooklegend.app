"use client";

import {
  Ban, ChevronLeft, ChevronsUp, Copy, Ellipsis, Gift, Key, Link2, LogOut, Mail, MicOff, Pencil, Scale, Shield, ShieldOff, Star, StickyNote, Trash2, TriangleAlert, Undo2,
  UserX, Coins,
} from "lucide-react";
import Link from "@/admin/components/link";
import { api, seg } from "@/admin/lib/api";
import { useIsAdmin, useMe } from "@/admin/lib/hooks";
import { FOREVER, nowSecs } from "@/admin/lib/format";
import { RULES, recordOf } from "@/admin/lib/rules";
import type { UserDetail } from "@/admin/lib/types";
import { usePlayerActions } from "../player-dialogs";
import { useRefresh } from "../providers";
import { useDialogs } from "../providers/dialogs";
import { useLocale } from "../providers/locale";
import { useToasts } from "../providers/toasts";
import {
  AlertBox, Avatar, Badge, Btn, Card, Flag, DropMenu, Meter, RulesMark, TimeAgo, UserBadges, levelTip, playerHref, useRulesNames, type MenuItem,
} from "../ui/bits";
import { useCopy } from "./copy";

/** Where the overview's addresses card is (the header's badge jumps there). */
export const NETWORK_ID = "pl-network";

/** The player's card: who they are, the key facts, and the actions on them. */
export function PlayerHeader({ d }: { d: UserDetail }) {
  const { t, tf, tn, fmtNum, fmtDate, fmtDateOnly, countryName } = useLocale();
  const { rulesName } = useRulesNames();
  const levelText = d.user.level ? levelTip(d.user, { t, tf, fmtNum }) : "";
  const me = useMe();
  const admin = useIsAdmin();
  const actions = usePlayerActions();
  const dialogs = useDialogs();
  const { attempt } = useToasts();
  const refresh = useRefresh();
  const copy = useCopy();
  const u = d.user;
  const now = nowSecs();
  const banned = !!u.banned_until && u.banned_until > now;
  const muted = !!u.muted_until && u.muted_until > now;
  const isSelf = me.username.toLowerCase() === u.username.toLowerCase();
  const staff = u.role === "admin" || u.role === "moderator";
  const linked = d.linked_accounts?.length || 0;

  const more: (MenuItem | "-" | { group: string } | null)[] = [
    { label: t("Copy the name"), icon: Copy, onSelect: () => copy(u.username) },
    { label: t("Add a staff note"), icon: StickyNote, onSelect: () => actions.note(u, "note") },
    u.status_message ? { label: t("Clear the status message"), icon: Trash2, onSelect: () => void actions.quick(u, "clear-status", {}, t("Status message cleared.")) } : null,
    {
      label: t("Sign out everywhere"),
      icon: LogOut,
      onSelect: async () => {
        const ok = await dialogs.confirm({
          title: tf("Sign {name} out everywhere?", { name: u.username }),
          text: t("Every session of the account ends; the player signs in again."),
          confirm: t("Sign out"),
          tone: "warning",
        });
        if (ok) void actions.quick(u, "logout-all", {}, t("Signed out everywhere."));
      },
    },
    ...(admin
      ? ([
          "-",
          { group: t("Administrators") },
          { label: t("Rename…"), icon: Pencil, onSelect: () => actions.rename(u) },
          { label: t("Change the role…"), icon: Shield, onSelect: () => actions.role(u) },
          { label: t("Set a new password…"), icon: Key, onSelect: () => actions.password(u) },
          { label: t("Give coins…"), icon: Coins, onSelect: () => actions.coins(u) },
          { label: t("Give an item…"), icon: Gift, onSelect: () => void actions.item(u) },
          { label: t("Give VIP days…"), icon: Star, onSelect: () => actions.vip(u) },
          isSelf ? null : { label: t("Adjust the rating…"), icon: Scale, onSelect: () => actions.rating(u, d.history) },
          // A staff member who lost their phone and their recovery codes.
          d.two_step_at
            ? {
                label: t("Turn two-step verification off…"),
                icon: ShieldOff,
                onSelect: async () => {
                  const ok = await dialogs.confirm({
                    title: tf("Turn {name}'s two-step verification off?", { name: u.username }),
                    text: t("For a lost phone. They are signed out of the portal everywhere and set it up again at their next sign-in. Make sure it is really them asking."),
                    confirm: t("Turn off"),
                    tone: "danger",
                    icon: ShieldOff,
                  });
                  if (ok && (await attempt(() => api("/users/" + seg(u.username) + "/two-step/reset", { method: "POST" }), t("Two-step verification turned off.")))) refresh();
                },
              }
            : null,
        ] as const)
      : []),
  ];

  return (
    <>
      <Link className="pl-back" href="/admin/players">
        <ChevronLeft className="icon" aria-hidden />
        {t("Players")}
      </Link>
      <Card className="pl-head">
        <div className="pl-head-main">
          <span className="pl-avatar">
            <Avatar name={u.username} size="lg" code={u.avatar} />
            {u.online ? <span className="pl-dot" title={t("Online now")} /> : null}
          </span>
          <div className="pl-who">
            <h1>{u.username}</h1>
            <div className="pl-badges">
              {u.level ? <Badge kind="accent" icon={ChevronsUp} title={levelText}>{tf("Level {n}", { n: fmtNum(u.level) })}</Badge> : null}
              <UserBadges u={u} />
              {linked ? (
                <Link className="badge warning pl-linked" href={playerHref(u.username) + "#" + NETWORK_ID}
                  title={t("Other accounts were made from the address this one was made from")}>
                  <Link2 className="icon" aria-hidden />
                  {tn(linked, "{n} account from the same address", "{n} accounts from the same address")}
                </Link>
              ) : null}
            </div>
          </div>
          {u.deleted_at ? null : (
            <div className="pl-actions">
              {isSelf ? null : <Btn label={t("Message")} icon={Mail} onClick={() => actions.message(u)} />}
              {isSelf ? null : <Btn label={t("Warn")} icon={TriangleAlert} onClick={() => actions.note(u, "warning")} />}
              {isSelf ? null : <span className="pl-sep" aria-hidden />}
              {isSelf ? null : muted ? (
                <Btn label={t("Unmute")} icon={Undo2} onClick={() => void actions.quick(u, "unmute", {}, t("Unmuted."))} />
              ) : (
                <Btn label={t("Mute")} icon={MicOff} onClick={() => actions.mute(u)} />
              )}
              {!isSelf && u.online ? <Btn label={t("Disconnect")} icon={UserX} onClick={() => actions.kick(u)} /> : null}
              {isSelf ? null : banned ? (
                <Btn label={t("Lift the ban")} icon={Undo2} onClick={() => actions.unban(u)} />
              ) : (
                <Btn label={t("Ban")} kind="danger-soft" icon={Ban} onClick={() => actions.ban(u)} />
              )}
              <DropMenu
                trigger={
                  <button type="button" className="btn">
                    <Ellipsis className="icon" aria-hidden />
                    {t("More")}
                  </button>
                }
                items={more}
              />
            </div>
          )}
        </div>
        <dl className="pl-facts">
          {u.level ? (
            <div className="pl-fact-level">
              <dt>{t("Experience")}</dt>
              <dd title={levelText + "\n" + tf("{n} XP in all", { n: fmtNum(u.xp || 0) })}>
                {u.level_span ? (
                  <>
                    <Meter value={u.level_xp || 0} max={u.level_span} label={levelText} />
                    <span className="num">{tf("{into} / {span} XP", { into: fmtNum(u.level_xp || 0), span: fmtNum(u.level_span) })}</span>
                  </>
                ) : (
                  <span className="pl-tier">{t("the top level")}</span>
                )}
              </dd>
            </div>
          ) : null}
          <div>
            <dt>{t("Profile country")}</dt>
            <dd title={u.country || undefined}>
              <Flag code={u.country} />
              {u.country ? countryName(u.country) : <span className="faint">{t("No country")}</span>}
            </dd>
          </div>
          {RULES.map((r) => {
            const x = recordOf(u, r);
            return (
              <div key={r}>
                <dt><RulesMark rules={r} />{rulesName(r)}</dt>
                <dd title={tn(x.games, "{n} rated game", "{n} rated games")}>
                  <b className={x.games ? "" : "faint"}>{fmtNum(x.rating)}</b>
                  {!x.games ? <span className="pl-tier none">{t("not played yet")}</span> : x.tier ? <span className="pl-tier">{t(x.tier)}</span> : null}
                </dd>
              </div>
            );
          })}
          <div>
            <dt>{t("Joined")}</dt>
            <dd title={fmtDate(u.created_at)}>{fmtDateOnly(u.created_at)}</dd>
          </div>
          <div>
            <dt>{t("Last seen")}</dt>
            {u.online ? <dd className="tone-success">{t("Online now")}</dd> : <dd><TimeAgo at={u.last_seen} /></dd>}
          </div>
          {staff ? (
            <div>
              <dt>{t("Two-step verification")}</dt>
              {d.two_step_at ? (
                <dd className="tone-success" title={fmtDate(d.two_step_at)}>{t("On")}</dd>
              ) : (
                <dd className="tone-warning">{t("Not set up yet")}</dd>
              )}
            </div>
          ) : null}
          <div className="pl-fact-minor">
            <dt>{t("Account ID")}</dt>
            <dd className="mono">{u.id}</dd>
          </div>
        </dl>
      </Card>
      {banned || muted || u.deleted_at ? (
        <div className="stack tight pl-alerts">
          {u.deleted_at ? <AlertBox tone="info" title={t("Account deleted")} text={tf("Deleted and anonymised on {when}.", { when: fmtDate(u.deleted_at) })} /> : null}
          {banned ? (
            <AlertBox
              tone="danger"
              title={u.banned_until! >= FOREVER ? t("Banned for good") : tf("Banned until {when}", { when: fmtDate(u.banned_until) })}
              text={u.ban_reason ? tf("Reason: {reason}", { reason: u.ban_reason }) : null}
            />
          ) : null}
          {muted ? <AlertBox tone="warning" title={tf("Muted until {when}", { when: fmtDate(u.muted_until) })} text={t("They can play but not write in the chat.")} /> : null}
        </div>
      ) : null}
    </>
  );
}
