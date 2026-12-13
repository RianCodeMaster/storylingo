import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { breadcrumbLd, Crumbs, JsonLd, LevelLinks, levelName } from "@/components/Library";
import { PrintButton } from "@/components/PrintButton";
import { PhraseLevels, PhraseRows, PrintedFrom, topicHref, TopicLinks, topicText, topicTrail } from "@/components/TopicPages";
import { editionLanguages, publicTopics } from "@/lib/catalog";
import { fill, shareCard, siteUrl } from "@/lib/site";
import { getEdition } from "../../dictionaries";

/**
 * The phrases for one situation as a public page (/spaans/topic/health): the free ones of every level with translation
 * and sound, the words that go with them, and one button to practise them in the app. The rest of the topic is in
 * Plus; the page says how many there are.
 */
export async function generateStaticParams({ params }: { params: { edition: string } }) {
  const topics = (await publicTopics(params.edition)).map(({ topic }) => ({ topic: topic as string }));
  // Cache Components wants at least one address per edition; one without phrases gets a placeholder that is a 404.
  return topics.length ? topics : [{ topic: "-" }];
}

async function topicOf(params: PageProps<"/[edition]/topic/[topic]">["params"]) {
  const { edition, dict } = await getEdition();
  const asked = (await params).topic;
  const topics = await publicTopics(edition.slug);
  return { edition, dict, topics, here: topics.find((t) => t.topic === asked) };
}

export async function generateMetadata({ params }: PageProps<"/[edition]/topic/[topic]">): Promise<Metadata> {
  const { edition, dict, here } = await topicOf(params);
  if (!here) return {};
  const title = topicText(dict, edition, dict.topicPages.title, here.topic);
  const description = topicText(dict, edition, dict.topicPages.description, here.topic, {
    count: here.phrases.length, example: here.phrases[0].text,
  });
  return {
    title,
    description,
    alternates: { canonical: topicHref(edition, here.topic), languages: editionLanguages(edition, `/topic/${here.topic}`) },
    openGraph: shareCard(edition.base, edition.slug, { title, description, type: "article" }),
  };
}

export default async function TopicPage({ params }: PageProps<"/[edition]/topic/[topic]">) {
  const { edition, dict, topics, here } = await topicOf(params);
  if (!here) notFound();
  const t = dict.topicPages;
  const title = topicText(dict, edition, t.title, here.topic);
  const trail = [...topicTrail(edition, dict), { name: dict.phrases.topics[here.topic], href: topicHref(edition, here.topic) }];
  const levels = [...new Set(here.phrases.map((p) => p.level))];
  return (
    <main className="read">
      <JsonLd data={breadcrumbLd(siteUrl(), trail)} />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "LearningResource",
          name: title,
          inLanguage: edition.base,
          learningResourceType: "phrase list",
          educationalLevel: levels.join(", "),
          isAccessibleForFree: true,
          url: `${siteUrl()}${topicHref(edition, here.topic)}`,
          teaches: here.phrases.map((p) => p.text),
        }}
      />
      <Crumbs trail={trail.slice(0, 2)} />
      <h1>{title}</h1>
      <p>{t.intro}</p>
      <PrintButton label={t.print} />
      {levels.map((level) => (
        <section key={level}>
          <h2 className="section-title">{level} · {levelName(dict, level)}</h2>
          <PhraseRows rows={here.phrases.filter((p) => p.level === level)} edition={edition} listen={t.listen} />
        </section>
      ))}
      <div className="read-play">
        {here.total > here.phrases.length && <strong>{fill(t.total, { total: here.total })}</strong>}
        <Link className="cta" href={`/${edition.slug}/phrases?topic=${here.topic}`}>
          {t.practise} <span className="arrow">→</span>
        </Link>
        <span className="muted small">{t.practiseSub}</span>
      </div>
      {here.words.length > 0 && (
        <section>
          <h2 className="section-title">{t.words}</h2>
          <PhraseRows rows={here.words} edition={edition} listen={t.listen} />
        </section>
      )}
      <PrintedFrom path={topicHref(edition, here.topic)} />
      <section className="no-print">
        <h2 className="section-title">{t.others}</h2>
        <TopicLinks edition={edition} dict={dict} topics={topics} current={here.topic} />
      </section>
      <PhraseLevels edition={edition} dict={dict} />
      <LevelLinks edition={edition} dict={dict} />
    </main>
  );
}
