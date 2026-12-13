import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { breadcrumbLd, Crumbs, JsonLd, langName, levelName, libraryTrail, LevelLinks, StoryList, StoryScenes, StoryWords } from "@/components/Library";
import { PhraseRows, topicText } from "@/components/TopicPages";
import { editionLanguages, publicLevelPhrases, publicStories, publicStory } from "@/lib/catalog";
import { EDITIONS } from "@/lib/editions";
import { direction } from "@/lib/locales";
import { fill, shareCard, siteUrl } from "@/lib/site";
import { getEdition } from "../../dictionaries";

/**
 * One level of an edition (/almanya/level/a1): what that level means, and its stories. Lowercase in the address,
 * as people type it; levels the edition does not offer are a 404.
 */
export function generateStaticParams({ params }: { params: { edition: string } }) {
  return (EDITIONS[params.edition]?.stories.levels ?? []).map((l) => ({ level: l.toLowerCase() }));
}

async function levelOf(params: PageProps<"/[edition]/level/[level]">["params"]) {
  const { edition, dict } = await getEdition();
  const level = (await params).level.toUpperCase();
  return { edition, dict, level: edition.stories.levels.includes(level) ? level : null };
}

export async function generateMetadata({ params }: PageProps<"/[edition]/level/[level]">): Promise<Metadata> {
  const { edition, dict, level } = await levelOf(params);
  if (!level) return {};
  const lang = langName(dict, edition.target);
  const count = (await publicStories(edition.slug)).filter((s) => s.level === level).length;
  const title = fill(dict.seo.levelTitle, { lang, level, levelName: levelName(dict, level) });
  const description = fill(dict.seo.levelDescription, { lang, level, count });
  return {
    title,
    description,
    alternates: {
      canonical: `/${edition.slug}/level/${level.toLowerCase()}`,
      languages: editionLanguages(edition, `/level/${level.toLowerCase()}`, (e) => e.stories.levels.includes(level)),
    },
    // A level whose stories are still to come has nothing to find yet.
    robots: count ? undefined : { index: false, follow: true },
    openGraph: shareCard(edition.base, edition.slug, { title, description }),
  };
}

export default async function LevelPage({ params }: PageProps<"/[edition]/level/[level]">) {
  const { edition, dict, level } = await levelOf(params);
  if (!level) notFound();
  const stories = (await publicStories(edition.slug)).filter((s) => s.level === level);
  // The start of this level's first free story: whoever searched for "stories A1" reads one at once.
  const free = stories.find((s) => s.free);
  const story = free && (await publicStory(edition.slug, free.slug));
  const taste = story?.scenes.length ? story : null;
  // One phrase of each topic as a taste of the level's phrases.
  const phrases = (await publicLevelPhrases(edition.slug, level)).map((g) => g.phrases[0]);
  const lang = langName(dict, edition.target);
  const trail = [
    ...libraryTrail(edition, dict),
    { name: `${level} · ${levelName(dict, level)}`, href: `/${edition.slug}/level/${level.toLowerCase()}` },
  ];
  return (
    <main className="read">
      <JsonLd data={breadcrumbLd(siteUrl(), trail)} />
      <Crumbs trail={trail.slice(0, 2)} />
      <h1>{fill(dict.seo.levelTitle, { lang, level, levelName: levelName(dict, level) })}</h1>
      {dict.seo.levelAbout[level as keyof typeof dict.seo.levelAbout] && (
        <p>{dict.seo.levelAbout[level as keyof typeof dict.seo.levelAbout]}</p>
      )}
      {/* Start: the app's wizard at its level question, with this level already chosen. */}
      <Link className="cta" href={`/${edition.slug}?step=level&level=${level}`}>
        {dict.seo.start} <span className="arrow">→</span>
      </Link>
      <StoryList edition={edition} dict={dict} stories={stories} />
      {taste && (
        <>
          <section>
            <h2 className="section-title">
              {dict.seo.storyWord}: <Link href={`/${edition.slug}/read/${taste.slug}`} dir="ltr" lang={edition.target}>{taste.title}</Link>
            </h2>
            <StoryScenes scenes={taste.scenes.slice(0, 2)} target={edition.target} base={edition.base} />
            <Link href={`/${edition.slug}/read/${taste.slug}`} className="read-more">{dict.seo.readOn} {direction(edition.base) === "rtl" ? "←" : "→"}</Link>
          </section>
          <StoryWords story={taste} dict={dict} target={edition.target} />
        </>
      )}
      {phrases.length > 0 && (
        <section>
          <h2 className="section-title">
            {topicText(dict, edition, dict.topicPages.levelTitle, undefined, { level, levelName: levelName(dict, level) })}
          </h2>
          <PhraseRows rows={phrases.slice(0, 8)} edition={edition} listen={dict.topicPages.listen} />
          <Link href={`/${edition.slug}/level/${level.toLowerCase()}/phrases`} className="read-more">{dict.seo.readOn} {direction(edition.base) === "rtl" ? "←" : "→"}</Link>
        </section>
      )}
      <LevelLinks edition={edition} dict={dict} />
    </main>
  );
}
