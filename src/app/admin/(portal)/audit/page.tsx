"use client";

import { useInfiniteQuery } from "@tanstack/react-query";
import { Download, FileText, X } from "lucide-react";
import type { ReactNode } from "react";
import { AUDIT, AUDIT_GROUPS, PLAYER_ACTIONS, auditLook, isKnownAction, useAuditWords, useDayLabel } from "@/admin/components/audit";
import { useLocale } from "@/admin/components/providers/locale";
import { useToasts } from "@/admin/components/providers/toasts";
import { Badge, Btn, Card, Empty, ErrorPage, PageHead, PageLoading, PersonLink } from "@/admin/components/ui/bits";
import { api } from "@/admin/lib/api";
import { saveFile } from "@/admin/lib/download";
import { useDebouncedParam, useIsAdmin, useQueryParams } from "@/admin/lib/hooks";
import type { AuditEntry } from "@/admin/lib/types";
import "@/admin/styles/moderation.css";

interface AuditPage {
  entries: AuditEntry[];
  next?: number | null;
}

/** The log as a spreadsheet: never a formula in a cell. */
function exportCsv(entries: AuditEntry[]) {
  const cell = (v: unknown) => {
    let s = String(v ?? "");
    if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
    return '"' + s.replaceAll('"', '""') + '"';
  };
  const lines = [["id", "when", "staff", "action", "target", "details"].join(",")].concat(
    entries.map((e) => [e.id, new Date(e.at * 1000).toISOString(), e.staff, e.action, e.target, e.details].map(cell).join(",")),
  );
  saveFile("snook-legend-audit-" + new Date().toISOString().slice(0, 10) + ".csv", new Blob(["﻿" + lines.join("\r\n")], { type: "text/csv;charset=utf-8" }));
}

export default function AuditPage() {
  const { t, tf, tn, lang } = useLocale();
  const { toast } = useToasts();
  const { get, set } = useQueryParams();
  const { auditLabel } = useAuditWords();
  const [search, setSearch] = useDebouncedParam("q", 350);
  const q = get("q");
  const action = get("action");
  const target = get("target");

  const log = useInfiniteQuery({
    queryKey: ["/audit", q, action, target],
    initialPageParam: null as number | null,
    queryFn: ({ pageParam, signal }) =>
      api<AuditPage>("/audit?" + new URLSearchParams({ q, action, target, ...(pageParam ? { before: String(pageParam) } : {}) }), { signal }),
    getNextPageParam: (last) => last.next ?? undefined,
    placeholderData: (prev) => prev,
  });

  const entries = log.data?.pages.flatMap((p) => p.entries) ?? [];
  // The entries by the viewer's day, newest first (as they come).
  const days: AuditEntry[][] = [];
  for (const e of entries) {
    const last = days[days.length - 1];
    if (last && new Date(last[0].at * 1000).toDateString() === new Date(e.at * 1000).toDateString()) last.push(e);
    else days.push([e]);
  }
  const byName = (a: string, b: string) => auditLabel(a).localeCompare(auditLabel(b), lang);
  const grouped = new Set(AUDIT_GROUPS.flatMap(([, as]) => as));
  const others = Object.keys(AUDIT).filter((a) => !grouped.has(a)).sort(byName);
  const filtered = !!(q || action || target);
  const loadMore = async () => {
    const r = await log.fetchNextPage();
    if (r.isError) toast(r.error instanceof Error ? r.error.message : String(r.error), "error");
  };

  let body;
  if (log.isError && !log.data) body = <ErrorPage error={log.error} onRetry={() => void log.refetch()} />;
  else if (!log.data) body = <PageLoading />;
  else
    body = (
      <Card className={"mod-audit-card" + (log.isFetching && !log.isFetchingNextPage ? " fetching" : "")}>
        {entries.length ? (
          <>
            <div className="mod-audit">
              {days.map((list) => (
                <Day key={list[0].id} list={list} />
              ))}
            </div>
            <div className="pager">
              <span>{tn(entries.length, "{n} entry shown", "{n} entries shown")}</span>
              {log.hasNextPage ? (
                <Btn label={t("Load more")} kind="sm" busy={log.isFetchingNextPage} onClick={() => void loadMore()} />
              ) : (
                <span className="faint">{t("The beginning of the log")}</span>
              )}
            </div>
          </>
        ) : (
          <Empty icon={FileText} title={filtered ? t("Nothing found") : t("Nothing yet")} text={filtered ? t("Try other words or another action.") : t("Every staff action is written here.")} />
        )}
      </Card>
    );

  return (
    <div>
      <PageHead title={t("Audit log")} sub={t("Every staff action, newest first")}>
        <Btn label={t("Export CSV")} icon={Download} disabled={!entries.length} title={tn(entries.length, "{n} entry shown, as a spreadsheet", "{n} entries shown, as a spreadsheet")}
          onClick={() => exportCsv(entries)} />
      </PageHead>
      <div className="toolbar">
        <input className="input wide" type="search" placeholder={t("Staff, player or words")} aria-label={t("Search")} value={search} onChange={(e) => setSearch(e.target.value)} />
        <select className="select mod-action-select" aria-label={t("Action")} value={action} onChange={(e) => set({ action: e.target.value })}>
          <option value="">{t("Every action")}</option>
          {AUDIT_GROUPS.map(([label, actions]) => (
            <optgroup key={label} label={t(label)}>
              {actions.slice().sort(byName).map((a) => <option key={a} value={a}>{auditLabel(a)}</option>)}
            </optgroup>
          ))}
          {others.map((a) => <option key={a} value={a}>{auditLabel(a)}</option>)}
          {action && !isKnownAction(action) ? <option value={action}>{action}</option> : null}
        </select>
        {target ? (
          <span className="mod-filter-chip">
            {tf("Player: {name}", { name: target })}
            <Btn label={t("Clear")} kind="sm ghost" icon={X} iconOnly onClick={() => set({ target: null })} />
          </span>
        ) : null}
        {filtered ? <Btn label={t("Clear the filters")} kind="ghost" icon={X} onClick={() => { setSearch(""); set({ q: null, action: null, target: null }); }} /> : null}
      </div>
      {body}
    </div>
  );
}

/** One day of the log: its name as a heading (a screen reader goes from
 * day to day), then its entries. */
function Day({ list }: { list: AuditEntry[] }) {
  const label = useDayLabel()(list[0].at);
  return (
    <div className="mod-audit-day">
      <h3 className="mod-day">
        <span>{label}</span>
      </h3>
      <ol className="mod-entries">
        {list.map((e) => (
          <Entry key={e.id} e={e} />
        ))}
      </ol>
    </div>
  );
}

/** One staff action: when, who, what (its badge), on whom or what, and its details. */
function Entry({ e }: { e: AuditEntry }) {
  const { t, fmtClock, fmtDate } = useLocale();
  const { auditLabel, auditTarget } = useAuditWords();
  const admin = useIsAdmin();
  const [tone, Icon] = auditLook(e.action);
  const login = e.action === "login";
  const target = login ? null : PLAYER_ACTIONS.has(e.action) && e.target ? (
    <PersonLink name={e.target} avatar={false} />
  ) : e.target ? (
    <span className={/^#?\d+$/.test(e.target) ? "mono" : ""} title={auditTarget(e)}>{auditTarget(e)}</span>
  ) : null;
  return (
    <li className="mod-entry">
      <time className="mod-time" dateTime={new Date(e.at * 1000).toISOString()} title={fmtDate(e.at)}>{fmtClock(e.at)}</time>
      <span className="mod-entry-staff">
        <PersonLink name={e.staff} />
      </span>
      <span className="mod-entry-action">
        <Badge kind={tone} icon={Icon}>{auditLabel(e.action)}</Badge>
      </span>
      <span className="mod-entry-target">{target ?? <span className="faint">—</span>}</span>
      {/* A sign-in's address: administrators only (the server sends it to
          them alone), and never a place. */}
      <span className="mod-entry-details">
        {login ? (admin && e.details ? withIp(t("from {ip}"), <span className="ip">{e.details}</span>) : null) : e.details}
      </span>
    </li>
  );
}

/** A translated text with a node where its `{ip}` is. */
function withIp(text: string, node: ReactNode) {
  const [before, after = ""] = text.split("{ip}");
  return (
    <>
      {before}
      {node}
      {after}
    </>
  );
}
