import type { MetadataRoute } from "next";
import { publicEditions, publicLevelPhrases, publicStories, publicTopics, storyLanguages } from "@/lib/catalog";
import { ITEM_SLUGS, MOCK_SLUG, PART_SLUGS } from "@/lib/dtz-seo";
import { examsOf } from "@/lib/exam";
import { siteUrl } from "@/lib/site";

/**
 * Every public page for search engines (/sitemap.xml): per edition its home, its tracks, the library, each level and
 * each story, with the same story in the other base languages as alternates. The app's own screens (a story being
 * played, review, account) are not in it: those are for learners, not for search results.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const site = siteUrl();
  // The landing page first: where everyone starts who has not chosen their languages yet.
  const pages: MetadataRoute.Sitemap = [
    { url: `${site}/`, changeFrequency: "weekly", priority: 1 },
    ...["nl", "en", "ar"].map((lang) => ({ url: `${site}/?lang=${lang}`, changeFrequency: "weekly" as const, priority: 1 })),
    // The partner program for teachers and schools (docs/partners.md), in each of its languages.
    ...["nl", "en", "ar"].map((lang) => ({ url: `${site}/partners?lang=${lang}`, changeFrequency: "monthly" as const, priority: 0.8 })),
  ];
  for (const edition of publicEditions()) {
    const at = (path: string) => `${site}/${edition.slug}${path}`;
    const stories = await publicStories(edition.slug);
    pages.push({ url: at(""), changeFrequency: "weekly", priority: 1 });
    for (const track of edition.tracks) pages.push({ url: at(`/${track.slug}`), changeFrequency: "monthly", priority: 0.9 });
    pages.push({ url: at("/read"), changeFrequency: "weekly", priority: 0.8 });
    // The public DTZ pages (app/[edition]/dtz): the overview, each part and each photo, planning task and letter.
    if (examsOf(edition).some((e) => e.id === "dtz")) {
      pages.push({ url: at("/dtz"), changeFrequency: "weekly", priority: 0.9 });
      pages.push({ url: at(`/dtz/${MOCK_SLUG}`), changeFrequency: "monthly", priority: 0.9 });
      for (const [part, { slug }] of Object.entries(PART_SLUGS)) {
        pages.push({ url: at(`/dtz/${slug}`), changeFrequency: "monthly", priority: 0.8 });
        for (const item of Object.values(ITEM_SLUGS[part] ?? {})) {
          pages.push({ url: at(`/dtz/${slug}/${item.slug}`), changeFrequency: "monthly", priority: 0.7 });
        }
      }
    }
    const topics = await publicTopics(edition.slug);
    if (topics.length) pages.push({ url: at("/topic"), changeFrequency: "monthly", priority: 0.8 });
    for (const { topic } of topics) pages.push({ url: at(`/topic/${topic}`), changeFrequency: "monthly", priority: 0.8 });
    for (const level of edition.stories.levels) {
      if (!(await publicLevelPhrases(edition.slug, level)).length) continue;
      pages.push({ url: at(`/level/${level.toLowerCase()}/phrases`), changeFrequency: "monthly", priority: 0.8 });
    }
    if (edition.videos.length) pages.push({ url: at("/videos"), changeFrequency: "weekly", priority: 0.7 });
    if (edition.game) pages.push({ url: at("/game"), changeFrequency: "monthly", priority: 0.8 });
    for (const level of edition.stories.levels.filter((l) => stories.some((s) => s.level === l))) {
      pages.push({ url: at(`/level/${level.toLowerCase()}`), changeFrequency: "weekly", priority: 0.7 });
    }
    for (const story of stories) {
      const languages = Object.fromEntries(
        Object.entries(await storyLanguages(edition.slug, story.slug)).map(([lang, path]) => [lang, `${site}${path}`]),
      );
      pages.push({ url: at(`/read/${story.slug}`), changeFrequency: "monthly", priority: 0.6, lastModified: story.published ?? undefined, alternates: { languages } });
    }
  }
  return pages;
}
