import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { breadcrumbLd, Crumbs, JsonLd, LevelLinks, levelName } from "@/components/Library";
import { PrintButton } from "@/components/PrintButton";
import { PhraseRows, PrintedFrom, topicText, topicTrail } from "@/components/TopicPages";
import { editionLanguages, publicLevelPhrases } from "@/lib/catalog";
import { type Edition, EDITIONS } from "@/lib/editions";
import { shareCard, siteUrl } from "@/lib/site";
import { getEdition } from "../../../dictionaries";

/** The free phrases of one level (/almanya/level/a1/phrases), by topic: for whoever searches "German phrases A1 pdf". */
export function generateStaticParams({ params }: { params: { edition: string } }) {
  return (EDITIONS[params.edition]?.stories.levels ?? []).map((l) => ({ level: l.toLowerCase() }));
}

type Props = PageProps<"/[edition]/level/[level]/phrases">;

const href = (edition: Edition, level: string) => `/${edition.slug}/level/${level.toLowerCase()}/phrases`;

async function pageOf(params: Props["params"]) {
  const { edition, dict } = await getEdition();
  const level = (await params).level.toUpperCase();
  const groups = edition.stories.levels.includes(level) ? await publicLevelPhrases(edition.slug, level) : [];
  const more = { level, levelName: levelName(dict, level) };
  return { edition, dict, level, groups, title: topicText(dict, edition, dict.topicPages.levelTitle, undefined, more), more };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { edition, dict, level, groups, title, more } = await pageOf(params);
  if (!groups.length) return {};
  const description = topicText(dict, edition, dict.topicPages.levelDescription, undefined, {
    ...more, count: groups.reduce((n, g) => n + g.phrases.length, 0), example: groups[0].phrases[0].text,
  });
  return {
    title,
    description,
    alternates: {
      canonical: href(edition, level),
      languages: editionLanguages(edition, `/level/${level.toLowerCase()}/phrases`, (e) => e.stories.levels.includes(level)),
    },
    openGraph: shareCard(edition.base, edition.slug, { title, description, type: "article" }),
  };
}

export default async function LevelPhrasesPage({ params }: Props) {
  const { edition, dict, level, groups, title } = await pageOf(params);
  if (!groups.length) notFound();
  const t = dict.topicPages;
  const trail = [...topicTrail(edition, dict), { name: level, href: href(edition, level) }];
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
          educationalLevel: level,
          isAccessibleForFree: true,
          url: `${siteUrl()}${href(edition, level)}`,
          teaches: groups.flatMap((g) => g.phrases.map((p) => p.text)),
        }}
      />
      <Crumbs trail={trail.slice(0, 2)} />
      <h1>{title}</h1>
      <p>{t.levelIntro}</p>
      <PrintButton label={t.print} />
      {groups.map((g) => (
        <section key={g.topic}>
          <h2 className="section-title">{dict.phrases.topics[g.topic]}</h2>
          <PhraseRows rows={g.phrases} edition={edition} listen={t.listen} />
        </section>
      ))}
      <div className="read-play">
        <Link className="cta" href={`/${edition.slug}/phrases?level=${level}`}>
          {t.practise} <span className="arrow">→</span>
        </Link>
        <span className="muted small">{t.practiseSub}</span>
      </div>
      <PrintedFrom path={href(edition, level)} />
      <LevelLinks edition={edition} dict={dict} />
    </main>
  );
}
