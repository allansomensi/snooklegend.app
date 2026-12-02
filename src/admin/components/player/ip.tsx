"use client";

import { Copy, Network } from "lucide-react";
import Link from "next/link";
import { Fragment, type ReactNode } from "react";
import { useLocale } from "../providers/locale";
import { Btn } from "../ui/bits";
import { useCopy } from "./copy";

/** Four numbers of 0 to 255 (no leading zero), as the server reads them. */
const isV4 = (s: string) => {
  const parts = s.split(".");
  return parts.length === 4 && parts.every((x) => /^(0|[1-9]\d{0,2})$/.test(x) && Number(x) <= 255);
};

/** Eight groups of hexadecimal (or fewer with one "::"), the last two
 * maybe written as a version 4 address (::ffff:192.0.2.1). */
const isV6 = (s: string) => {
  if (!s.includes(":")) return false;
  let text = s;
  const tail = text.slice(text.lastIndexOf(":") + 1);
  if (tail.includes(".")) {
    if (!isV4(tail)) return false;
    text = text.slice(0, text.length - tail.length) + "0:0";
  }
  const halves = text.split("::");
  if (halves.length > 2) return false;
  const groups = halves.flatMap((h) => (h ? h.split(":") : []));
  if (!groups.every((g) => /^[0-9a-f]{1,4}$/i.test(g))) return false;
  return halves.length === 2 ? groups.length < 8 : groups.length === 8;
};

/** Whether a search is an IP address (version 4 or 6), the way the
 * server tells one from a name: it then lists the accounts made from it
 * and those connected from it now (administrators). */
export const isIp = (s: string) => {
  const text = s.trim();
  return isV4(text) || isV6(text);
};

/** The players list of the accounts made from an address or connected
 * from it now (administrators). */
export const ipHref = (ip: string) => "/admin/players?q=" + encodeURIComponent(ip);

/** A translated text with nodes in place of its {placeholders}. */
export function rich(text: string, parts: Record<string, ReactNode>): ReactNode {
  return text.split(/(\{\w+\})/g).map((bit, k) => {
    const m = bit.match(/^\{(\w+)\}$/);
    return <Fragment key={k}>{m && m[1] in parts ? parts[m[1]] : bit}</Fragment>;
  });
}

/** An address in the mono face, with a button that copies it and,
 * optionally, a link to the accounts that used it. Never a place: the
 * portal doesn't derive a location from an address. */
export function IpValue({ ip, link = true }: { ip: string; link?: boolean }) {
  const { t } = useLocale();
  const copy = useCopy();
  return (
    <span className="pl-ip">
      <span className="ip">{ip}</span>
      <Btn label={t("Copy the address")} kind="sm ghost" icon={Copy} iconOnly onClick={() => copy(ip)} />
      {link ? (
        <Link className="pl-ip-link" href={ipHref(ip)}>
          <Network className="icon" aria-hidden />
          {t("Accounts from this address")}
        </Link>
      ) : null}
    </span>
  );
}
