// A league as the game shows it: its emblem by its name, in its colour.

import { leagueEmblem, tierByKey, type TierKey } from "@/lib/ranking";

/**
 * A league's emblem, `size` pixels across (the picture is 128). By the
 * league's name it says nothing a reader doesn't hear already, so its text
 * is empty; where it stands alone, `alt` names the league.
 */
export function LeagueEmblem({ league, size, alt = "", className = "" }: { league: TierKey; size: number; alt?: string; className?: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element -- a 6 KB picture, shown small
    <img
      src={leagueEmblem(league)}
      alt={alt}
      width={size}
      height={size}
      loading="lazy"
      decoding="async"
      draggable={false}
      className={`shrink-0 select-none ${className}`}
    />
  );
}

/**
 * A league by a player: its name (in the visitor's language) in a pill of
 * its colour, with its emblem standing out of the pill's left end.
 */
export function LeagueBadge({ league, name, large = false }: { league: TierKey; name: string; large?: boolean }) {
  const { color } = tierByKey(league);
  return (
    <span
      className={`inline-flex items-center whitespace-nowrap rounded-full font-semibold ${
        large ? "ml-2 gap-2 py-1 pr-4 text-[14px]" : "ml-1.5 gap-1.5 py-1 pr-3 text-[12px]"
      }`}
      style={{ color, backgroundColor: `${color}1a`, boxShadow: `inset 0 0 0 1px ${color}40` }}
    >
      <LeagueEmblem league={league} size={large ? 44 : 34} className={large ? "-my-3 -ml-2" : "-my-2 -ml-1.5"} />
      {name}
    </span>
  );
}
