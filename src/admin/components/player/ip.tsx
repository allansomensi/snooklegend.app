"use client";

import { Copy, Network } from "lucide-react";
import Link from "next/link";
import { Fragment, type ReactNode } from "react";
import { useLocale } from "../providers/locale";
import { Btn } from "../ui/bits";
import { useCopy } from "./copy";

/** An IP address as typed (version 4, or 6 with its colons), as the
 * command palette reads it. */
const IP = /^(\d{1,3}(\.\d{1,3}){3}|[0-9a-f]{0,4}(:[0-9a-f]{0,4}){2,7})$/i;

export const isIp = (s: string) => IP.test(s.trim()) && /[.:]/.test(s);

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
