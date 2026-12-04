import { noCard, playerCard } from "@/components/PlayerOgImage";

// The player's picture for social networks (the page's og:image), at an
// address ending in .png, which the trailing-slash redirect leaves alone.
export const revalidate = 60;

export async function GET(_request: Request, { params }: RouteContext<"/[lang]/jugador/[name]/card.png">) {
  const { lang, name } = await params;
  // Only under its own language, as the page next to it.
  return lang === "es" ? playerCard("es", name) : noCard();
}
