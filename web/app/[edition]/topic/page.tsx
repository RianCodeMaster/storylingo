import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { breadcrumbLd, Crumbs, JsonLd, LevelLinks } from "@/components/Library";
import { PhraseLevels, topicHref, topicText, topicTrail } from "@/components/TopicPages";
import { editionLanguages, publicTopics } from "@/lib/catalog";
import { fill, shareCard, siteUrl } from "@/lib/site";
import { TOPIC_ICONS } from "@/lib/topics";
import { getEdition } from "../dictionaries";

/** Every topic with free phrases of an edition (/spaans/topic), each with a taste; its own page has them all. */
export async function generateMetadata(): Promise<Metadata> {
  const { edition, dict } = await getEdition();
  const title = topicText(dict, edition, dict.topicPages.overviewTitle);
  const description = topicText(dict, edition, dict.topicPages.overviewDescription);
  return {
    title,
    description,
    alternates: { canonical: topicHref(edition), languages: editionLanguages(edition, "/topic") },
    openGraph: shareCard(edition.base, edition.slug, { title, description }),
  };
}

export default async function TopicsPage() {
  const { edition, dict } = await getEdition();
  const topics = await publicTopics(edition.slug);
  if (!topics.length) notFound();
  const trail = topicTrail(edition, dict);
  return (
    <main className="read">
      <JsonLd data={breadcrumbLd(siteUrl(), trail)} />
      <Crumbs trail={trail.slice(0, 1)} />
      <h1>{topicText(dict, edition, dict.topicPages.overviewTitle)}</h1>
      <p>{topicText(dict, edition, dict.topicPages.overviewDescription)}</p>
      <nav className="topic-list">
        {topics.map((t) => (
          <Link key={t.topic} href={topicHref(edition, t.topic)} className="story-row">
            <span className="story-row-blank" aria-hidden>{TOPIC_ICONS[t.topic]}</span>
            <div>
              <strong>{dict.phrases.topics[t.topic]}</strong>
              <span className="muted small" dir="ltr" lang={edition.target}>{t.phrases.slice(0, 2).map((p) => p.text).join(" ")}</span>
              <span className="read-tag">{fill(dict.topicPages.count, { count: t.phrases.length })} · {dict.seo.free}</span>
            </div>
          </Link>
        ))}
      </nav>
      <PhraseLevels edition={edition} dict={dict} />
      <LevelLinks edition={edition} dict={dict} />
    </main>
  );
}
