"use client";

import { Activity, CircleStop, Eye, Network, Trophy, Users } from "lucide-react";
import { usePlayerActions } from "@/admin/components/player-dialogs";
import { useRefresh } from "@/admin/components/providers";
import { useLocale } from "@/admin/components/providers/locale";
import { useViewer } from "@/admin/components/providers/viewer";
import { Badge, Btn, Card, CardHead, DataTable, Empty, PersonLink, RulesBadge } from "@/admin/components/ui/bits";
import { useIsAdmin } from "@/admin/lib/hooks";
import { recordOf } from "@/admin/lib/rules";
import type { Live, Room } from "@/admin/lib/types";
import { sameAddress, sharedWith, sortedRooms, type OnlinePlayer } from "./live-data";

/** The games on the server: who plays whom, under which rules, how far
 * they are; "Watch" opens the replay viewer, and an administrator can end a
 * game that is stuck. Both players online from one address are flagged. */
export function GamesPanel({ d, onPlayers }: { d: Live; onPlayers: () => void }) {
  const { t, tn, fmtNum } = useLocale();
  const viewer = useViewer();
  const admin = useIsAdmin();
  const actions = usePlayerActions();
  const refresh = useRefresh();
  const shared = sharedWith(d);
  const byName = new Map(d.players.map((p) => [p.username, p as OnlinePlayer]));
  const rooms = sortedRooms(d.rooms);
  const playing = rooms.filter((r) => !r.finished).length;
  const flagged = rooms.filter((r) => !r.finished && sameAddress(shared, r)).length;

  if (!rooms.length) {
    return (
      <Card>
        <Empty icon={Activity} title={t("No games right now")} text={t("Games appear here as soon as they start.")} />
        {d.players.length ? (
          <div className="live-empty-action">
            <Btn label={t("See who is online")} kind="sm" icon={Users} onClick={onPlayers} />
          </div>
        ) : null}
      </Card>
    );
  }

  const sub = [
    tn(playing, "{n} game being played", "{n} games being played"),
    rooms.length > playing ? tn(rooms.length - playing, "{n} game just finished", "{n} games just finished") : null,
  ].filter(Boolean).join(" · ");

  return (
    <Card>
      <CardHead title={t("Games in progress")} sub={sub} icon={Activity}>
        {flagged ? (
          <Badge kind="warning" icon={Network} title={t("Both players are connected from the same IP address: it could be one person with two accounts, or two people in the same home.")}>
            {tn(flagged, "{n} game between players on one IP address", "{n} games between players on one IP address")}
          </Badge>
        ) : null}
      </CardHead>
      <DataTable lead={2} className="live-gtable" headers={[
        { label: "#", cls: "live-id" },
        t("Players"),
        t("Game"),
        { label: t("Shots"), cls: "num" },
        t("State"),
        { label: <span className="sr-only">{t("Actions")}</span>, text: "" },
      ]}>
        {rooms.map((r) => {
          const same = sameAddress(shared, r);
          return (
            <tr key={r.id} className={(r.finished ? "dim" : "") + (same && !r.finished ? " live-row-warn" : "")}>
              <td className="mono faint live-id hide-xs">#{r.id}</td>
              <td>
                <div className="live-vs">
                  <Side r={r} k={0} p={byName.get(r.players[0])} />
                  <Side r={r} k={1} p={byName.get(r.players[1])} />
                </div>
                {same ? <SameAddress ip={admin ? d.addresses?.[r.players[0]] : undefined} /> : null}
              </td>
              <td>
                <span className="badges">
                  <RulesBadge rules={r.rules} />
                  {r.rated ? <Badge kind="accent">{t("Rated")}</Badge> : <Badge>{t("Casual")}</Badge>}
                  {r.tournament ? <Badge kind="info" icon={Trophy}>{t("Tournament")}</Badge> : null}
                </span>
              </td>
              <td className="num">{fmtNum(r.shots)}</td>
              <td>
                {r.finished ? <Badge>{t("Finished")}</Badge> : <Badge kind="success dot">{t("Playing")}</Badge>}
                <span className="mono faint live-id-xs">#{r.id}</span>
              </td>
              <td className="actions-cell">
                <span className="row">
                  <Btn label={t("Watch")} kind="sm" icon={Eye} onClick={() => viewer.open("/live/" + r.id + "/view")} />
                  {admin && !r.finished ? (
                    <Btn label={t("End a stuck game")} kind="sm" icon={CircleStop} iconOnly className="live-end"
                      onClick={() => actions.endLive({ id: r.id, players: r.players }, !!r.tournament, () => void refresh())} />
                  ) : null}
                </span>
              </td>
            </tr>
          );
        })}
      </DataTable>
    </Card>
  );
}

/** One of the two players: their picture, name and rating under the
 * game's rules. The first ends with "vs", so that when the second goes to
 * the next line both pictures stay one under the other. */
function Side({ r, k, p }: { r: Room; k: 0 | 1; p?: OnlinePlayer }) {
  const { t, fmtNum } = useLocale();
  const name = r.players[k];
  return (
    <span className="live-side">
      <PersonLink name={name} code={p?.avatar} />
      {p && !p.guest ? <span className="num faint live-side-rating">{fmtNum(recordOf(p, r.rules).rating)}</span> : null}
      {k ? null : <span className="live-vs-sep">{t("vs")}</span>}
    </span>
  );
}

/** The warning on a game whose two players are online from one address
 * (the address itself for administrators only). */
function SameAddress({ ip }: { ip?: string }) {
  const { t, tf } = useLocale();
  const why = ip
    ? tf("Both players are connected from {ip}: it could be one person with two accounts, or two people in the same home.", { ip })
    : t("Both players are connected from the same IP address: it could be one person with two accounts, or two people in the same home.");
  return (
    <span className="live-flag" title={why}>
      <Badge kind="warning" icon={Network}>{t("Same IP address")}</Badge>
      <span className="sr-only">{why}</span>
    </span>
  );
}
