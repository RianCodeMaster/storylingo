import Image from "next/image";
import Link from "next/link";
import { DTZ_SEO } from "@/lib/dtz-seo";
import { loginHref } from "@/lib/account";
import { examsOf } from "@/lib/exam";
import { Brand } from "@/components/Brand";
import { legalTitle } from "@/components/Legal";
import { publicStories, publicTopics, type PublicCard, type PublicScene, type PublicStory } from "@/lib/catalog";
import type { Edition } from "@/lib/editions";
import type { Dictionary } from "@/lib/i18n";
import { direction } from "@/lib/locales";
import { plusOf } from "@/lib/products";
import { fill } from "@/lib/site";

/**
 * The building blocks of the public pages (app/[edition]/read, app/[edition]/level): server-rendered, so a search
 * engine reads the whole page without running the app. Every link stays inside the public pages or leads into the
 * app with one clear button.
 */

/** Whether a visitor without Plus or the story's pack can read it; the same rule as the database. */
export const isLockedCard = (edition: Edition, s: PublicCard) => s.product !== null || (!s.free && !!plusOf(edition));

/** Where a locked story leads in the app: its pack, or Plus. */
export const unlockHref = (edition: Edition, s: PublicCard) =>
  `/${edition.slug}/p/${s.product ?? plusOf(edition)?.slug ?? ""}`;

export function StoryList({ edition, dict, stories }: { edition: Edition; dict: Dictionary; stories: PublicCard[] }) {
  return (
    <div className="read-list">
      {stories.map((s) => {
        const locked = isLockedCard(edition, s);
        return (
          <Link key={s.slug} href={`/${edition.slug}/read/${s.slug}`} className="story-row">
            {s.cover ? (
              <Image src={s.cover} alt={s.title} width={1152} height={896} sizes="110px" />
            ) : (
              <span className="story-row-blank">📖</span>
            )}
            <div>
              <strong dir="ltr" lang={edition.target}>{s.title}</strong>
              {s.summary && <span className="muted small">{s.summary}</span>}
              <span className={`read-tag${locked ? " read-tag-plus" : ""}`}>
                {s.level} · {locked ? dict.seo.plus : dict.seo.free}
              </span>
            </div>
          </Link>
        );
      })}
    </div>
  );
}

/** A free story's key words with their meaning. */
export function StoryWords({ story, dict, target }: { story: PublicStory; dict: Dictionary; target: string }) {
  if (!story.words.length) return null;
  return (
    <section>
      <h2 className="section-title">{dict.seo.words}</h2>
      <dl className="read-words">
        {story.words.map((w) => (
          <div key={w.text}>
            <dt dir="ltr" lang={target}>{w.text}</dt>
            <dd>{w.gloss}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

/** Scenes as text: the picture (the first one is the cover, already on the page), the sentences and the translation. */
export function StoryScenes({ scenes, target, base }: { scenes: PublicScene[]; target: string; base: string }) {
  return scenes.map((scene) => (
    <article key={scene.position} className="read-scene">
      {scene.image && scene.position > 1 && (
        <Image src={scene.image} alt={scene.translation ?? ""} width={1152} height={896} sizes="(max-width: 640px) 92vw, 608px" />
      )}
      <p dir="ltr" lang={target} className="read-text">{scene.text}</p>
      {scene.translation && <p dir={direction(base)} className="muted read-translation">{scene.translation}</p>}
    </article>
  ));
}

/** The way back up: edition, all stories, a level. The same trail goes into the page's structured data. */
export function Crumbs({ trail }: { trail: { name: string; href: string }[] }) {
  return (
    <nav className="crumbs" aria-label="breadcrumb">
      <Brand small />
      {trail.map((c, i) => (
        <span key={c.href}>
          {i > 0 && <span className="crumbs-sep">›</span>}
          <Link href={c.href}>{c.name}</Link>
        </span>
      ))}
    </nav>
  );
}

/** The levels of an edition as links, at the bottom of every public page, so every level is one click away. */
export async function LevelLinks({ edition, dict }: { edition: Edition; dict: Dictionary }) {
  const filled = new Set((await publicStories(edition.slug)).map((s) => s.level));
  return (
    <nav className="read-levels" aria-label={dict.seo.levels}>
      <strong>{dict.seo.levels}</strong>
      <div>
        {edition.stories.levels.filter((l) => filled.has(l)).map((level) => (
          <Link key={level} href={`/${edition.slug}/level/${level.toLowerCase()}`} className="read-level">
            {level} · {dict.level.names[level as keyof typeof dict.level.names]}
          </Link>
        ))}
      </div>
      <Link href={`/${edition.slug}/read`}>{dict.seo.allStories} →</Link>
      {(await publicTopics(edition.slug)).length > 0 && (
        <Link href={`/${edition.slug}/topic`}>{dict.topicPages.overview} →</Link>
      )}
      {examsOf(edition).some((e) => e.id === "dtz") && DTZ_SEO[edition.base] && (
        <Link href={`/${edition.slug}/dtz`}>{DTZ_SEO[edition.base].overview} →</Link>
      )}
      {edition.tracks.map((t) => (
        <Link key={t.slug} href={`/${edition.slug}/${t.slug}`}>{t.title} →</Link>
      ))}
      <span className="muted small">
        <Link href={`/${edition.slug}/terms`}>{legalTitle(edition.base, "terms")}</Link>
        {" · "}
        <Link href={`/${edition.slug}/privacy`}>{legalTitle(edition.base, "privacy")}</Link>
        {" · "}
        <a href={loginHref(edition.base)}>{dict.account.login}</a>
      </span>
    </nav>
  );
}

/** Structured data for search engines (schema.org), in the page as JSON-LD. */
export function JsonLd({ data }: { data: object }) {
  // "<" escaped, so no text in the data can close the script tag.
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />;
}

export const breadcrumbLd = (base: string, trail: { name: string; href: string }[]) => ({
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: trail.map((c, i) => ({ "@type": "ListItem", position: i + 1, name: c.name, item: `${base}${c.href}` })),
});

/** The edition's own name and the trail's first steps, shared by every public page. */
export const libraryTrail = (edition: Edition, dict: Dictionary) => [
  { name: edition.name, href: `/${edition.slug}` },
  { name: dict.seo.allStories, href: `/${edition.slug}/read` },
];

export const levelName = (dict: Dictionary, level: string) =>
  dict.level.names[level as keyof typeof dict.level.names] ?? level;

export const langName = (dict: Dictionary, code: string) => dict.seo.lang[code as keyof typeof dict.seo.lang] ?? code;

/** The library's title, with the levels that really have stories ("A1–B1"); easiest first, as publicStories gives them. */
export const libraryTitle = (edition: Edition, dict: Dictionary, stories: PublicCard[]) =>
  fill(dict.seo.libraryTitle, {
    lang: langName(dict, edition.target),
    levels: [...new Set([stories[0]?.level, stories.at(-1)?.level])].filter(Boolean).join("–"),
  });
