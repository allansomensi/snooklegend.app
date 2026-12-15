import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import es from "./es.json" with { type: "json" };
import ptBR from "./pt-BR.json" with { type: "json" };

/** Every source file of the portal (its code and its pages). */
function sources(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return sources(path);
    return /\.(ts|svelte)$/.test(name) && !name.endsWith(".test.ts") ? [path] : [];
  });
}

/** The string literal that starts at `rest` ("…" or '…'), or null. */
function literal(rest: string): string | null {
  const quote = rest[0];
  if (quote !== '"' && quote !== "'") return null;
  let out = "";
  for (let k = 1; k < rest.length; k++) {
    const c = rest[k];
    if (c === "\\") out += rest[++k];
    else if (c === quote) return out;
    else out += c;
  }
  return null;
}

/** The texts the portal shows: the first argument of t(, tf( and msg(
 * (`locale.t(` too), and the two of tn(n, "…", "…"). */
function texts(code: string): string[] {
  const found: string[] = [];
  for (const m of code.matchAll(/(?:(?<![\w.$])|(?<=\blocale\.))(t|tf|msg)\(\s*/g)) {
    const s = literal(code.slice(m.index + m[0].length));
    if (s !== null) found.push(s);
  }
  for (const m of code.matchAll(/(?:(?<![\w.$])|(?<=\blocale\.))tn\(/g)) {
    // tn(n, "one", "many"): the two literals after the first comma at depth 0.
    let k = m.index + m[0].length;
    let depth = 0;
    for (; k < code.length; k++) {
      const c = code[k];
      if (c === "(" || c === "[" || c === "{") depth++;
      else if (c === ")" || c === "]" || c === "}") depth--;
      else if (c === "," && depth === 0) break;
    }
    let rest = code.slice(k + 1).trimStart();
    const one = literal(rest);
    if (one === null) continue;
    rest = rest.slice(rest.indexOf(rest.charAt(0), 1) + 1).replace(/^\s*,\s*/, "");
    const many = literal(rest);
    found.push(one);
    if (many !== null) found.push(many);
  }
  return found;
}

const DICTS = [["pt-BR", ptBR], ["es", es]] as [string, Record<string, string>][];

describe("the portal's words", () => {
  const src = join(import.meta.dirname, "../..");
  const all = [join(src, "lib"), join(src, "routes")].flatMap(sources).flatMap((f) => texts(readFileSync(f, "utf8")));

  it("are found in the code", () => {
    expect(all.length).toBeGreaterThan(400);
  });

  it("all have their Portuguese and Spanish", () => {
    const missing = new Set<string>();
    for (const s of all) {
      for (const [lang, dict] of DICTS) {
        if (!dict[s]) missing.add(`${lang}: ${s}`);
      }
    }
    expect([...missing].sort()).toEqual([]);
  });

  it("name every league the server may send", () => {
    // `Tier::name` in the game (crates/proto/src/lib.rs), shown with t(x.tier);
    // and the tiers of a server before 0.14.4, which had seven.
    const leagues = ["Rookie", ...["Amateur", "Skilled", "Professional", "Master", "Grandmaster"].flatMap((f) => [`${f} I`, `${f} II`]), "Legend"];
    const before = ["Amateur", "Skilled", "Expert", "Master", "Grandmaster"];
    expect(leagues).toHaveLength(12);
    for (const [, dict] of DICTS) {
      expect([...leagues, ...before].filter((name) => !dict[name])).toEqual([]);
    }
  });

  it("keep the same placeholders in every language", () => {
    const wrong: string[] = [];
    const holes = (s: string) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort().join(",");
    for (const [, dict] of DICTS) {
      for (const [en, there] of Object.entries(dict)) {
        if (holes(en) !== holes(there)) wrong.push(`${en} → ${there}`);
      }
    }
    expect(wrong).toEqual([]);
  });
});
