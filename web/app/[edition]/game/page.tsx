import { notFound, redirect } from "next/navigation";
import { gameHref } from "@/lib/editions";
import { siteUrl } from "@/lib/site";
import { getEdition } from "../dictionaries";

/**
 * The address to share for an edition's browser game (content/editions/<slug>.yaml, game:; docs/spel-alba.md):
 * /spaans/game. Whoever taps it wanted the game, so it opens at once: no page in between. The game gets the
 * learner's language and the address to come back to (its "more in Qissio" cards link there).
 */
export default async function GamePage() {
  const { edition } = await getEdition();
  const play = gameHref(edition, siteUrl());
  if (!play) notFound();
  redirect(play);
}
