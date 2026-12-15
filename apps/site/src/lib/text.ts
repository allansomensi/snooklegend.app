// Small text helpers that the islands use too (they mustn't import the
// dictionaries: src/i18n/index.ts would bring all three languages along).

/** Replaces `{name}` placeholders. */
export function fmt(text: string, values: Record<string, string | number>): string {
  return text.replace(/\{(\w+)\}/g, (whole, key: string) => (key in values ? String(values[key]) : whole));
}

/**
 * Splits a step of the install instructions so file names, commands and
 * paths can be shown in a monospace font: the odd parts are code.
 */
export function richParts(text: string): string[] {
  return text.split(/(snook-legend[\w.*-]*|\.\/snook-legend|tar -xf [^\s]+ ?[^\s]*|~\/[\w./-]*[\w/])/g);
}
