// The game's profile pictures, as the portal shows them (static/avatars,
// copied from the game with scripts/sync-game-data.py).
import { AVATARS, RETIRED_AVATARS } from "./game-data.ts";

/** The picture for an avatar code (a retired face as the picture that
 * replaced it), or null for none or a code the portal doesn't know. */
export function avatarSrc(code?: string | null): string | null {
  if (!code) return null;
  const shown = RETIRED_AVATARS[code] ?? code;
  return AVATARS.includes(shown) ? `/avatars/${shown}.webp` : null;
}
