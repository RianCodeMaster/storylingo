import Link from "next/link";
import { libraryTrail } from "@/components/Library";
import { Listen } from "@/components/Listen";
import { publicLevelPhrases, type PublicPhrase, type PublicTopic } from "@/lib/catalog";
import type { Edition } from "@/lib/editions";
import type { Dictionary } from "@/lib/i18n";
import { fill, siteUrl } from "@/lib/site";
import { TOPIC_ICONS, type Topic } from "@/lib/topics";

/**
 * The building blocks of the public phrase pages (app/[edition]/topic): phrases for one situation, with translation and
 * sound, for whoever searches for "Spanish phrases at the doctor's" (docs/seo.md).
 */

export const topicHref = (edition: Edition, topic?: Topic) => `/${edition.slug}/topic${topic ? `/${topic}` : ""}`;

/** A text of these pages with the language ("Spanish") and, for one topic, the situation ("at the doctor's"). */
export const topicText = (dict: Dictionary, edition: Edition, text: string, topic?: Topic, more: Record<string, string | number> = {}) =>
  fill(text, {
    adj: dict.topicPages.langAdj[edition.target as keyof typeof dict.topicPages.langAdj] ?? "",
    topic: topic ? dict.topicPages.when[topic] : "",
    ...more,
  });

export const topicTrail = (edition: Edition, dict: Dictionary) => [
  libraryTrail(edition, dict)[0],
  { name: dict.topicPages.overview, href: topicHref(edition) },
];

/** Every topic of an edition as a tile, at most one of them left out: the page you are on. */
export function TopicLinks({ edition, dict, topics, current }: { edition: Edition; dict: Dictionary; topics: PublicTopic[]; current?: Topic }) {
  return (
    <nav className="topic-tiles">
      {topics.filter((t) => t.topic !== current).map((t) => (
        <Link key={t.topic} href={topicHref(edition, t.topic)}>
          <span aria-hidden>{TOPIC_ICONS[t.topic]}</span> {dict.phrases.topics[t.topic]}
        </Link>
      ))}
    </nav>
  );
}

/** The address of the page at the bottom of a print or PDF, so whoever gets the sheet can find the sound. */
export const PrintedFrom = ({ path }: { path: string }) => (
  <p className="print-only" dir="ltr">🔊 {new URL(path, siteUrl()).href.replace(/^https?:\/\//, "")}</p>
);

/** The levels with a page of phrases, as small links. */
export async function PhraseLevels({ edition, dict }: { edition: Edition; dict: Dictionary }) {
  const levels = edition.stories.levels;
  const filled = await Promise.all(levels.map((l) => publicLevelPhrases(edition.slug, l)));
  return (
    <nav className="read-levels" aria-label={dict.topicPages.byLevel}>
      <strong>{dict.topicPages.byLevel}</strong>
      <div>
        {levels.filter((_, i) => filled[i].length).map((l) => (
          <Link key={l} href={`/${edition.slug}/level/${l.toLowerCase()}/phrases`} className="read-level">{l}</Link>
        ))}
      </div>
    </nav>
  );
}

export function PhraseRows({ rows, edition, listen }: { rows: PublicPhrase[]; edition: Edition; listen: string }) {
  return (
    <ul className="phrase-rows">
      {rows.map((p) => (
        <li key={p.text}>
          <Listen audio={p.audio} text={p.text} lang={edition.target} label={listen} />
          <div>
            <strong dir="ltr" lang={edition.target}>{p.text}</strong>
            <span>{p.meaning}</span>
            {p.example && (
              <span className="small muted">
                <span dir="ltr" lang={edition.target}>{p.example}</span>
                {p.exampleMeaning && <> · {p.exampleMeaning}</>}
              </span>
            )}
          </div>
        </li>
      ))}
    </ul>
  );
}
