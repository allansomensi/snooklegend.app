// The game's screenshots on the site (public/shots/<locale>/<name>-<width>.webp,
// made from the game by scripts/make-assets.py), in the order of their
// captions in the dictionaries (`gallery.items`).

export const SHOTS = [
  "01-aim",
  "04-hall",
  "02-top",
  "03-elevation",
  "06-lounge",
  "13-ranking",
  "12-journey",
  "14-online",
  "05-opponents",
  "10-drills",
  "09-menu",
  "07-pictures",
  "08-rules",
  "11-league-up",
] as const;

export type ShotName = (typeof SHOTS)[number];

/** The gallery: all but the rules and the new league, shown in their own sections. */
export const GALLERY: readonly ShotName[] = SHOTS.filter((s) => s !== "08-rules" && s !== "11-league-up");

/** A screenshot's caption (its picture's text) in the visitor's language. */
export function shotCaption(items: readonly string[], name: ShotName): string {
  return items[SHOTS.indexOf(name)] ?? "";
}
