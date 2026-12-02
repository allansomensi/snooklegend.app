// What the live page works out from the server's /live answer.
import type { Live, LivePlayer, Room, Tournament } from "@/admin/lib/types";

/** A player online, with the fields of the server's PlayerInfo the shared
 * type leaves out (their picture's code, their level). */
export type OnlinePlayer = LivePlayer & { avatar?: string; level?: number; focus?: boolean };

/** What a player online is up to, for the filter of the list: in an online
 * game, looking for one, or in the lounge (away, or playing the computer,
 * included). */
export type Activity = "playing" | "looking" | "lounge";

export function activityOf(p: LivePlayer): Activity {
  if (p.status === "playing") return "playing";
  // At a table waiting for an opponent, or in the "Play now" queue.
  if (p.status === "waiting" || p.searching) return "looking";
  return "lounge";
}

/** Every player online (four or more) comes from one address: the server
 * sees its proxy's address, not theirs (SNOOK_LEGEND_CLIENT_IP_HEADER is
 * not set), so "the same address" says nothing about them. The dashboard
 * warns about it in the same case. */
export function oneAddress(d: Live): boolean {
  const g = d.shared_addresses || [];
  return d.players.length >= 4 && g.length === 1 && g[0].length >= d.players.length;
}

/** Who is online from the same address as whom (every staff member sees
 * the groups; only administrators see the addresses): each name, the
 * other names of its group. Nobody when everyone comes from one address. */
export function sharedWith(d: Live): Map<string, string[]> {
  const m = new Map<string, string[]>();
  if (oneAddress(d)) return m;
  for (const g of d.shared_addresses || []) for (const n of g) m.set(n, g.filter((x) => x !== n));
  return m;
}

/** Both players of a game are online from one address. */
export const sameAddress = (shared: Map<string, string[]>, r: Room) => !!shared.get(r.players[0])?.includes(r.players[1]);

/** The games being played first, the ones just over after them. */
export const sortedRooms = (rooms: Room[]) => [...rooms].sort((a, b) => Number(a.finished) - Number(b.finished));

/** A tournament as the server sends it, with what the shared type leaves out. */
export type LiveTournament = Omit<Tournament, "standings"> & {
  ends_at?: number | null;
  prizes?: [number, number];
  prize_pool?: number;
  /** An arena's points so far, best first (older servers: [name, points]). */
  standings?: ({ username: string; points: number; games?: number; streak?: number } | [string, number])[];
};

/** An arena's standing, the same whatever the server's version. */
export interface Standing { username: string; points: number; games: number | null; streak: number }

export const standingsOf = (tm: LiveTournament): Standing[] =>
  (tm.standings || []).map((s) => (Array.isArray(s) ? { username: s[0], points: s[1], games: null, streak: 0 } : { username: s.username, points: s.points ?? 0, games: s.games ?? null, streak: s.streak ?? 0 }));

const ORDER: Record<string, number> = { running: 0, registering: 1, finished: 2 };

/** The tournaments being played first, then those signing up, then the
 * finished ones. */
export const sortedTournaments = (ts: Tournament[]) => [...ts].sort((a, b) => (ORDER[a.state] ?? 3) - (ORDER[b.state] ?? 3)) as LiveTournament[];
