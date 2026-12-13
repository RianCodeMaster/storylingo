import Link from "next/link";
import { libraryTrail } from "@/components/Library";
import { Listen } from "@/components/Listen";
import type { PublicPhrase, PublicTopic } from "@/lib/catalog";
import type { Edition } from "@/lib/editions";
import type { Dictionary } from "@/lib/i18n";
import { fill } from "@/lib/site";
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
