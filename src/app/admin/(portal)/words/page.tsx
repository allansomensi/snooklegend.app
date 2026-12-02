"use client";

import { useQuery } from "@tanstack/react-query";
import { Ban, CircleCheck, History, Info, Plus, SearchCheck, ShieldAlert, WholeWord, X } from "lucide-react";
import { useId, useState } from "react";
import { useRefresh } from "@/admin/components/providers";
import { useDialogs } from "@/admin/components/providers/dialogs";
import { useLocale } from "@/admin/components/providers/locale";
import { useToasts } from "@/admin/components/providers/toasts";
import { AlertBox, Btn, Card, CardHead, Empty, PageHead, PersonLink, Segmented, Spinner, TimeAgo, Updated, useBusy } from "@/admin/components/ui/bits";
import { Loaded, updatedAt } from "@/admin/components/ui/loaded";
import { msg } from "@/admin/i18n";
import { api } from "@/admin/lib/api";
import { charCount } from "@/admin/lib/format";
import { useApi, useDebounced, useDebouncedParam, useQueryParams } from "@/admin/lib/hooks";
import type { BannedWord, WordCheck } from "@/admin/lib/types";
import "@/admin/styles/moderation.css";

/** The languages of the starting list, and "every language". */
const LANGS: [string, string][] = [["pt", msg("Portuguese")], ["en", msg("English")], ["es", msg("Spanish")], ["*", msg("Every language")]];

export default function WordsPage() {
  const { t } = useLocale();
  const q = useApi<{ words: BannedWord[]; max_word: number }>("/words");
  return (
    <div>
      <PageHead title={t("Banned words")} sub={t("Refused in the chats, status messages, notes, presents' messages and new usernames")}>
        <Updated at={updatedAt(q)} onRefresh={() => void q.refetch()} />
      </PageHead>
      <Loaded queries={[q]}>{(d) => <Words words={d.words} max={d.max_word} />}</Loaded>
    </div>
  );
}

function useLangName() {
  const { t } = useLocale();
  return (code: string) => {
    const known = LANGS.find(([c]) => c === code);
    return known ? t(known[1]) : code;
  };
}

function Words({ words, max }: { words: BannedWord[]; max: number }) {
  const { t, tn, tf, fmtNum } = useLocale();
  const dialogs = useDialogs();
  const { attempt } = useToasts();
  const refresh = useRefresh();
  const langName = useLangName();
  const { get, set } = useQueryParams();
  const [search, setSearch] = useDebouncedParam("q", 200);
  const lang = get("lang", "all");
  const term = get("q").toLowerCase();
  const langs = [...new Set([...LANGS.map(([c]) => c), ...words.map((w) => w.lang)])];
  const list = words
    .filter((w) => (lang === "all" || w.lang === lang) && (!term || w.word.includes(term)))
    .sort((a, b) => a.word.localeCompare(b.word));
  // The list in groups, one per language, in the order of the filter.
  const groups = langs.map((c) => [c, list.filter((w) => w.lang === c)] as const).filter(([, ws]) => ws.length);
  const added = words.filter((w) => w.added_by).sort((a, b) => b.added_at - a.added_at);
  const remove = async (w: BannedWord) => {
    const ok = await dialogs.confirm({
      title: t("Take this word off the list?"),
      text: t("Players can write it again at once."),
      confirm: t("Remove"),
      tone: "warning",
      details: <div className="preview-box"><b>{w.word}</b> · {langName(w.lang)}</div>,
    });
    if (ok && (await attempt(() => api("/words/remove", { method: "POST", body: { word: w.word, lang: w.lang } }), t("Word removed.")))) void refresh();
  };
  return (
    <div className="stack">
      <CheckBox />
      <div className="grid-aside">
        <Card>
          <CardHead title={t("The list")} sub={tn(words.length, "{n} word or phrase", "{n} words or phrases")} icon={WholeWord}>
            <input className="input mod-find" type="search" placeholder={t("Find a word")} aria-label={t("Find a word")} value={search} onChange={(e) => setSearch(e.target.value)} />
          </CardHead>
          <div className="card-body toolbar-in mod-langbar">
            <Segmented<string> name={t("Language")} value={lang} onChange={(v) => set({ lang: v === "all" ? null : v })}
              options={[["all", t("All"), words.length], ...langs.map((c) => [c, langName(c), words.filter((w) => w.lang === c).length] as [string, string, number])]} />
          </div>
          {groups.length ? (
            <div className="mod-langs">
              {groups.map(([c, ws]) => (
                <section key={c} className="mod-lang" aria-label={langName(c)}>
                  <div className="mod-lang-head">
                    <h4>{langName(c)}</h4>
                    {c === "*" ? <span className="faint">{t("Refused whatever the language")}</span> : <span className="mono faint">{c}</span>}
                    <span className="mod-lang-n num">{fmtNum(ws.length)}</span>
                  </div>
                  <ul className="mod-words">
                    {ws.map((w) => (
                      <li key={w.lang + ":" + w.word} className={"mod-word" + (w.added_by ? " added" : "")}
                        title={w.added_by ? tf("Added by {name}", { name: w.added_by }) : t("the starting list")}>
                        <span className="mod-word-text">{w.word}</span>
                        <Btn label={tf("Remove “{word}”", { word: w.word })} kind="sm ghost" icon={X} iconOnly onClick={() => void remove(w)} />
                      </li>
                    ))}
                  </ul>
                </section>
              ))}
            </div>
          ) : (
            <Empty icon={WholeWord} title={term ? t("No word matches") : t("No word in this language")} text={term ? t("Try another spelling, or every language.") : null} />
          )}
          <div className="pager">
            <span className="num">{fmtNum(list.length)} / {fmtNum(words.length)}</span>
            {added.length ? (
              <span className="mod-legend">
                <i aria-hidden />
                {t("Added by the staff")}
              </span>
            ) : null}
          </div>
        </Card>
        <div className="stack">
          <AddWord max={max} defaultLang={lang === "all" ? "pt" : lang} />
          {added.length ? (
            <Card>
              <CardHead title={t("Added by the staff")} sub={t("The newest first")} icon={History} />
              <ul className="mod-added">
                {added.slice(0, 6).map((w) => (
                  <li key={w.lang + ":" + w.word}>
                    <span className="mod-added-word">
                      <b>{w.word}</b>
                      <span className="faint">{langName(w.lang)}</span>
                    </span>
                    <span className="mod-added-by">
                      <PersonLink name={w.added_by} avatar={false} />
                      <span className="faint"><TimeAgo at={w.added_at} /></span>
                    </span>
                  </li>
                ))}
              </ul>
            </Card>
          ) : null}
          <Card className="inset flat">
            <div className="card-body mod-how">
              <b>{t("How matching works")}</b>
              <ul>
                <li>{t("By whole words, so innocent words that contain one are not refused.")}</li>
                <li>{t("It sees through case, accents, repeated letters, spaced or dotted letters (p.u.t.a) and leetspeak (Z0NK).")}</li>
                <li>{t("Words glued together get through: list those forms too.")}</li>
                <li>{t("Every list applies to everyone: the server doesn't know a line's language.")}</li>
              </ul>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}

/** "Would this message be refused?" as you type. */
function CheckBox() {
  const { t, tf } = useLocale();
  const langName = useLangName();
  const id = useId();
  const [text, setText] = useState("");
  const term = useDebounced(text.trim(), 300);
  const check = useQuery({
    queryKey: ["/words/preview", term],
    queryFn: ({ signal }) => api<WordCheck>("/words/preview", { method: "POST", body: { text: term }, signal }),
    enabled: !!term,
    staleTime: 30000,
  });
  const r = term && term === text.trim() ? check.data : undefined;
  const hit = (tok: string) => !!r?.word && r.word.split(" ").includes(tok);
  return (
    <Card className="mod-tester">
      <CardHead title={t("Would this message be refused?")} sub={t("Nothing is sent to anyone: the server only checks it.")} icon={SearchCheck} />
      <div className="card-body mod-tester-body">
        <textarea id={id} className="textarea" rows={3} aria-label={t("A message to try")} placeholder={t("Type a message as a player would")} value={text}
          onChange={(e) => setText(e.target.value)} />
        <div className="mod-verdict" aria-live="polite">
          {!text.trim() ? (
            <div className="mod-verdict-idle">
              <Info className="icon" aria-hidden />
              <span>{t("Type above: the answer shows here, with the words as the server reads them.")}</span>
            </div>
          ) : check.isError && term === text.trim() ? (
            <AlertBox tone="warning" title={check.error instanceof Error ? check.error.message : String(check.error)} />
          ) : !r ? (
            <span className="row muted"><Spinner />{t("Checking…")}</span>
          ) : (
            <>
              {r.blocked ? (
                <div className="mod-verdict-head danger">
                  <Ban className="icon" aria-hidden />
                  <div>
                    <b>{tf("Refused: “{word}”", { word: r.word || "?" })}</b>
                    <span>{tf("On the list of {lang}.", { lang: langName(r.lang || "*") })}</span>
                  </div>
                </div>
              ) : (
                <div className="mod-verdict-head success">
                  <CircleCheck className="icon" aria-hidden />
                  <div>
                    <b>{t("It gets through")}</b>
                    <span>{t("No word on the lists.")}</span>
                  </div>
                </div>
              )}
              {r.tokens.length ? (
                <div className="mod-tokens">
                  <span className="hint">{t("The words as they are matched")}</span>
                  <ul>
                    {r.tokens.map((tok, k) => (
                      <li key={k} className={hit(tok) ? "hit" : ""}>
                        {hit(tok) ? <Ban className="icon" aria-hidden /> : null}
                        {tok}
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
            </>
          )}
        </div>
      </div>
    </Card>
  );
}

function AddWord({ max, defaultLang }: { max: number; defaultLang: string }) {
  const { t, fmtNum } = useLocale();
  const { toast } = useToasts();
  const refresh = useRefresh();
  const id = useId();
  const [word, setWord] = useState("");
  const [lang, setLang] = useState(defaultLang);
  const [other, setOther] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, run] = useBusy();
  const code = lang === "other" ? other.trim() : lang;
  const n = charCount(word.trim());
  const add = () =>
    run(async () => {
      setError(null);
      if (!word.trim()) return setError(t("Write the word."));
      if (n > max) return setError(t("That word is too long."));
      if (!/^(\*|[a-z]{2,3}(-[A-Za-z]{2,4})?)$/.test(code)) return setError(t("Give a language code (pt, en, es…) or *."));
      try {
        await api("/words", { method: "POST", body: { word: word.trim(), lang: code } });
        toast(t("Word added."));
        setWord("");
        void refresh();
      } catch (e) {
        setError(e instanceof Error ? e.message : String(e));
      }
    });
  return (
    <Card>
      <CardHead title={t("Add a word or a phrase")} icon={Plus} />
      <div className="card-body stack mod-add">
        <div className="field">
          <label className="label" htmlFor={id + "-w"}>
            <span>{t("Word or phrase")}</span>
            <span className={"counter" + (n > max ? " over" : "")}>{fmtNum(n)} / {fmtNum(max)}</span>
          </label>
          <input id={id + "-w"} className={"input" + (error && !word.trim() ? " invalid" : "")} value={word} onChange={(e) => setWord(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); void add(); } }} />
        </div>
        <div className="field">
          <span className="label">{t("Language")}</span>
          <div className="chips" role="radiogroup" aria-label={t("Language")}>
            {[...LANGS, ["other", msg("Another…")] as [string, string]].map(([c, label]) => (
              <button key={c} type="button" role="radio" aria-checked={lang === c} className={"chip" + (lang === c ? " on" : "")} onClick={() => setLang(c)}>{t(label)}</button>
            ))}
          </div>
          {lang === "other" ? <input className="input" placeholder="fr, it, pt-PT…" aria-label={t("Language code")} value={other} onChange={(e) => setOther(e.target.value)} /> : null}
        </div>
        {error ? <AlertBox tone="danger" title={error} /> : null}
        <div className="mod-add-foot">
          <Btn label={t("Add to the list")} kind="primary" icon={Plus} busy={busy} onClick={() => void add()} />
          <span className="hint mod-add-hint"><ShieldAlert className="icon" aria-hidden />{t("Players are told which word made a text be refused.")}</span>
        </div>
      </div>
    </Card>
  );
}
