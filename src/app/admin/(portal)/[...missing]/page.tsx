"use client";

import { ArrowLeft, Compass, LayoutDashboard, Search } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useSyncExternalStore } from "react";
import { useCommand } from "@/admin/components/shell/command";
import { useLocale } from "@/admin/components/providers/locale";
import { useMe } from "@/admin/lib/hooks";
import { navItemsFor } from "@/admin/lib/nav";
import "@/admin/styles/modes.css";

/** The sections offered as a way on, in this order (those the role sees). */
const WAYS = ["players", "reports", "live", "doubles", "settings", "system"];

const subscribeNothing = () => () => {};

/** An address the portal doesn't have (inside the portal's frame). */
export default function Missing() {
  const { t } = useLocale();
  const me = useMe();
  const router = useRouter();
  const pathname = usePathname();
  const command = useCommand();
  const mod = useSyncExternalStore(subscribeNothing, () => (/Mac|iPhone|iPad/.test(navigator.platform) ? "⌘" : "Ctrl"), () => "Ctrl");
  const items = navItemsFor(me.role);
  const ways = WAYS.map((id) => items.find((n) => n.id === id)).filter((n) => !!n);
  return (
    <div className="adm-missing">
      <section className="card adm-missing-card" aria-labelledby="missing-title">
        <span className="adm-missing-icon" aria-hidden><Compass className="icon" /></span>
        <span className="adm-missing-code" aria-hidden>404</span>
        <h1 id="missing-title">{t("Nothing here")}</h1>
        <p className="adm-missing-text">{t("That page doesn't exist.")}</p>
        <code className="adm-missing-path" title={pathname}>{pathname}</code>
        <div className="adm-missing-actions">
          <Link className="btn primary" href="/admin/dashboard">
            <LayoutDashboard className="icon" aria-hidden />
            {t("Dashboard")}
          </Link>
          <button type="button" className="btn" onClick={() => router.back()}>
            <ArrowLeft className="icon" aria-hidden />
            {t("Back")}
          </button>
        </div>
        <button type="button" className="adm-missing-search" onClick={() => command.open()}>
          <Search className="icon" aria-hidden />
          <span>{t("Find a player, a game or a page")}</span>
          <span className="adm-missing-keys" aria-hidden><kbd>{mod}</kbd><kbd>K</kbd></span>
        </button>
      </section>
      {ways.length ? (
        <nav className="adm-missing-ways" aria-label={t("Sections")}>
          {ways.map((n) => {
            const Icon = n.icon;
            return (
              <Link key={n.id} href={"/admin/" + n.id} className="card adm-way">
                <span className="adm-way-icon" aria-hidden><Icon className="icon" /></span>
                <span>{t(n.label)}</span>
              </Link>
            );
          })}
        </nav>
      ) : null}
    </div>
  );
}
