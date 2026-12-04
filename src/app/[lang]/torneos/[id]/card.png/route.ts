import { noCard } from "@/components/PlayerOgImage";
import { tournamentCard } from "@/components/TournamentOgImage";

// The tournament's picture for social networks (the page's og:image), at an
// address ending in .png, which the trailing-slash redirect leaves alone.
export const revalidate = 60;

export async function GET(_request: Request, { params }: RouteContext<"/[lang]/torneos/[id]/card.png">) {
  const { lang, id } = await params;
  // Only under its own language, as the page next to it.
  return lang === "es" ? tournamentCard("es", id) : noCard();
}
