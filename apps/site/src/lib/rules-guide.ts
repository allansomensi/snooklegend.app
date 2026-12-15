// The rules guide's text: the rules exactly as the game shows them
// (src/content/rules, copied from the game's repository). "## <part>" starts
// a part, "### <title>" a rule; the same parts and rules, in the same order,
// in every language.

import type { Locale } from "../i18n";

/**
 * When the rules' text (src/content/rules) last changed: the guide's date
 * for search engines. Change it with the text.
 */
export const RULES_UPDATED = "2026-11-25";

export const RULES = ["brazilian", "official"] as const;
export type Rules = (typeof RULES)[number];

export type GuideRule = { id: string; title: string; text: string };
export type GuidePart = { id: string; title: string; rules: GuideRule[] };

const TEXTS = import.meta.glob<string>("../content/rules/*.md", { query: "?raw", import: "default", eager: true });

/** An anchor from a title: "A saída" → "a-saida". */
export function slugify(s: string): string {
  return s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/** The parts and rules of a rules file (comments, `#` lines, left out). */
export function parseRules(md: string, prefix: string): GuidePart[] {
  const parts: GuidePart[] = [];
  const used = new Set<string>();
  const unique = (base: string) => {
    let id = `${prefix}-${base}`;
    for (let k = 2; used.has(id); k++) id = `${prefix}-${base}-${k}`;
    used.add(id);
    return id;
  };
  for (const line of md.split("\n")) {
    const l = line.trimEnd();
    if (l.startsWith("### ")) {
      const title = l.slice(4).trim();
      parts.at(-1)?.rules.push({ id: unique(slugify(title)), title, text: "" });
    } else if (l.startsWith("## ")) {
      const title = l.slice(3).trim();
      parts.push({ id: unique(slugify(title)), title, rules: [] });
    } else if (l.startsWith("#") || l === "") {
      continue;
    } else {
      const rule = parts.at(-1)?.rules.at(-1);
      if (rule) rule.text = rule.text ? `${rule.text} ${l.trim()}` : l.trim();
    }
  }
  return parts;
}

export function readRules(rules: Rules, locale: Locale): GuidePart[] {
  const md = TEXTS[`../content/rules/${rules}.${locale}.md`];
  if (md === undefined) throw new Error(`No ${rules} rules in ${locale}`);
  return parseRules(md, rules === "brazilian" ? "br" : "wpa");
}
