import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { shareCard, siteUrl } from "@/lib/site";
import { getEdition } from "../dictionaries";

/**
 * The front door of an edition's browser game (content/editions/<slug>.yaml, game:; docs/spel-alba.md): what it is
 * and one button. The game itself lives apart (its own host), so this page is what search engines and shared links
 * see. The game gets the learner's language and the address to come back to: its "more in Qissio" cards link there.
 */
export async function generateMetadata(): Promise<Metadata> {
  const { edition } = await getEdition();
  if (!edition.game) return {};
  const { title, description } = edition.game;
  return {
    title,
    description,
    alternates: { canonical: `/${edition.slug}/game` },
    openGraph: shareCard(edition.base, edition.slug, { title, description }),
  };
}

export default async function GamePage() {
  const { edition, dict } = await getEdition();
  const game = edition.game;
  if (!game) notFound();
  const play = new URL(game.url);
  play.searchParams.set("lang", edition.base);
  play.searchParams.set("back", `${siteUrl()}/${edition.slug}`);
  return (
    <main className="read">
      <h1>{game.title}</h1>
      <p className="read-summary">{game.lead}</p>
      <ul>
        {game.points.map((point) => (
          <li key={point}>{point}</li>
        ))}
      </ul>
      <a className="cta cta-big" href={play.toString()}>
        {dict.game.play} <span className="arrow">→</span>
      </a>
      <p className="muted small">{dict.game.note}</p>
      <section>
        <p>{dict.game.after}</p>
        <Link className="cta cta-secondary" href={`/${edition.slug}`}>
          {dict.game.stories}
        </Link>
      </section>
    </main>
  );
}
