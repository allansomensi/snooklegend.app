"use client";

import { Star } from "lucide-react";
import type { UserDetail } from "@/admin/lib/types";
import { useLocale } from "../providers/locale";
import { Card, CardHead, Empty } from "../ui/bits";

export function PlayerAchievements({ d }: { d: UserDetail }) {
  const { t, tn, fmtDate, fmtDateOnly } = useLocale();
  const list = [...d.achievements].sort((a, b) => b[1] - a[1]);
  return (
    <Card>
      <CardHead title={t("Achievements")} sub={list.length ? tn(list.length, "{n} unlocked", "{n} unlocked") + " · " + t("newest first") : null} icon={Star} />
      {list.length ? (
        <div className="card-body">
          <ul className="pl-ach">
            {list.map(([code, at]) => (
              <li key={code}>
                <span className="pl-ach-icon" aria-hidden><Star className="icon" /></span>
                <span className="pl-ach-main">
                  <span className="mono" title={code}>{code}</span>
                  <time className="faint" dateTime={new Date(at * 1000).toISOString()} title={fmtDate(at)}>{fmtDateOnly(at)}</time>
                </span>
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <Empty icon={Star} title={t("No achievements yet")} text={t("What they unlock in the game shows up here, with the day.")} />
      )}
    </Card>
  );
}
