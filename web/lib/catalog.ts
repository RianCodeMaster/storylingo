import { createClient } from "@supabase/supabase-js";
import { cacheLife } from "next/cache";
import { type Edition, EDITIONS, showsEverything } from "./editions";
import { TOPICS, type Topic } from "./topics";

/**
 * The stories as search engines and first-time visitors see them: on the server, at build time and then cached,
 * with the publishable key and no learner. So the database decides what is public, the same way as for a visitor
 * in the app: a free story with all its scenes, a Plus or pack story with only its title, summary and picture.
 * The pages in app/[edition]/read and app/[edition]/level are made from this (docs/seo.md).
 */

export interface PublicCard {
  id: string;
  slug: string;
  title: string;
  level: string;
  summary: string | null;
  free: boolean;
  product: string | null;
  cover: string | null;
  published: string | null;
}

export interface PublicScene {
  position: number;
  text: string;
  translation: string | null;
  image: string | null;
}

export interface PublicStory extends PublicCard {
  /** Empty when the story is locked: its text stays in the database. */
  scenes: PublicScene[];
  words: { text: string; gloss: string | null }[];
}

type Asset = { id: string; storage_path: string } | { id: string; storage_path: string }[] | null;

/** A public file of the assets bucket. Online Supabase's own address; locally through the /sb rewrite. */
function fileUrl(asset: Asset): string | null {
  const a = Array.isArray(asset) ? asset[0] : asset;
  if (!a) return null;
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL || "/sb";
  return `${base}/storage/v1/object/public/assets/${a.storage_path}?v=${a.id}`;
}

function server() {
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!key) throw new Error("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY is not set (see web/.env.example)");
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_LOCAL_URL || "http://127.0.0.1:54321";
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}

/** The editions search engines may see: not the drafts (those exist only for the owner). */
export const publicEditions = (): Edition[] =>
  Object.values(EDITIONS).filter((e) => e.status !== "draft" || showsEverything());

/** An edition's stories, easiest first, in the same order and selection as the app (lib/story.ts, listStories). */
export async function publicStories(editionSlug: string): Promise<PublicCard[]> {
  "use cache";
  cacheLife("hours");
  const edition = EDITIONS[editionSlug];
  if (!edition) return [];
  const { data, error } = await server()
    .from("story_cards")
    .select("id, slug, title, cefr_level, summary, free, product, cover_id, cover_path, published_at")
    .eq("base_language", edition.base)
    .eq("language_code", edition.target)
    .overlaps("tags", edition.stories.tags)
    .in("cefr_level", edition.stories.levels)
    .order("cefr_level")
    .order("published_at")
    .order("slug");
  if (error) throw error;
  return data.map((s) => ({
    id: s.id,
    slug: s.slug,
    title: s.title,
    level: s.cefr_level,
    summary: s.summary,
    free: s.free,
    product: s.product,
    cover: s.cover_id ? fileUrl({ id: s.cover_id, storage_path: s.cover_path }) : null,
    published: s.published_at,
  }));
}

/** One story of an edition by its slug, or null when the edition does not show it. */
export async function publicStory(editionSlug: string, slug: string): Promise<PublicStory | null> {
  "use cache";
  cacheLife("hours");
  const card = (await publicStories(editionSlug)).find((s) => s.slug === slug);
  if (!card) return null;
  const base = EDITIONS[editionSlug].base;
  // A locked story comes back empty (row level security), and then only its card is shown.
  const { data, error } = await server()
    .from("stories")
    .select(
      `story_targets ( lexemes ( text, lexeme_glosses ( gloss ) ) ),
       scenes ( position, text, scene_localizations ( translation ), image:assets!image_asset_id ( id, storage_path ) )`,
    )
    .eq("id", card.id)
    .eq("story_targets.lexemes.lexeme_glosses.base_language", base)
    .eq("scenes.scene_localizations.base_language", base)
    .order("position", { referencedTable: "scenes" })
    .maybeSingle();
  if (error) throw error;
  if (!data) return { ...card, scenes: [], words: [] };
  type Lexeme = { text: string; lexeme_glosses: { gloss: string }[] };
  type SceneRow = { position: number; text: string; scene_localizations: { translation: string }[]; image: Asset };
  const words = (data.story_targets as unknown as { lexemes: Lexeme | Lexeme[] | null }[])
    .map((t) => (Array.isArray(t.lexemes) ? t.lexemes[0] : t.lexemes))
    .filter((l): l is Lexeme => !!l)
    .map((l) => ({ text: l.text, gloss: l.lexeme_glosses[0]?.gloss ?? null }));
  const scenes = (data.scenes as unknown as SceneRow[]).map((s) => ({
    position: s.position,
    text: s.text,
    translation: s.scene_localizations[0]?.translation ?? null,
    image: fileUrl(s.image),
  }));
  return { ...card, scenes, words };
}

/**
 * The same story in the other editions of its language (Arabic, Dutch, English around the same German story), for
 * the hreflang links that tell search engines these pages are one story in several languages.
 */
export async function storyLanguages(editionSlug: string, slug: string): Promise<Record<string, string>> {
  const { target, base } = EDITIONS[editionSlug];
  const out: Record<string, string> = { [base]: `/${editionSlug}/read/${slug}` };
  for (const e of publicEditions().filter((e) => e.target === target)) {
    // One edition per base language: the first, so the same address is chosen every time.
    if (out[e.base]) continue;
    if ((await publicStories(e.slug)).some((s) => s.slug === slug)) out[e.base] = `/${e.slug}/read/${slug}`;
  }
  return out;
}

/**
 * The same page in the other editions of this language, for hreflang; `path` is what comes after the edition
 * ("/read"). One edition per base language, this one first.
 */
export function editionLanguages(edition: Edition, path: string, has: (e: Edition) => boolean = () => true): Record<string, string> {
  const out: Record<string, string> = {};
  for (const e of [edition, ...publicEditions()]) {
    if (e.target === edition.target && !out[e.base] && has(e)) out[e.base] = `/${e.slug}${path}`;
  }
  return out;
}

export interface PublicPhrase {
  topics: string[]; // the first is the main one
  level: string;
  text: string;
  meaning: string | null;
  audio: string | null;
  example: string | null; // words: a short sentence with the word, and in the base language
  exampleMeaning: string | null;
}

export interface PublicTopic {
  topic: Topic;
  phrases: PublicPhrase[];
  words: PublicPhrase[];
  total: number; // all phrases of this topic, also the ones behind Plus
}

/**
 * What an edition shows for free per topic of daily life, easiest first: phrases and the words that go with them. The
 * database hands out only the free part (docs/plus.md). Topics with too little for a page of their own are left out.
 */
export async function publicTopics(editionSlug: string): Promise<PublicTopic[]> {
  "use cache";
  cacheLife("hours");
  const edition = EDITIONS[editionSlug];
  if (!edition) return [];
  type Row = {
    level: string; position: number; topics: string[]; example?: string | null;
    lexemes: { text: string; lexeme_glosses: { gloss: string; example?: string | null }[]; audio: Asset };
  };
  const load = async (section: "phrases" | "words") => {
    const extra = section === "words" ? ", example" : "";
    const { data, error } = await server()
      .from(section)
      .select(`level, position, topics${extra}, lexemes!inner ( text, language_code, lexeme_glosses ( gloss${extra} ), audio:assets!audio_asset_id ( id, storage_path ) )`)
      .eq("lexemes.language_code", edition.target)
      .eq("lexemes.lexeme_glosses.base_language", edition.base)
      .in("level", edition.stories.levels)
      .order("level")
      .order("position")
      .returns<Row[]>();
    if (error) throw error;
    return data;
  };
  const [phrases, words, counts] = await Promise.all([
    load("phrases"), load("words"), server().from("phrase_topic_counts").select("level, topic, total").eq("language_code", edition.target),
  ]);
  if (counts.error) throw counts.error;
  // A card can have two topics; the cards whose main topic this is come first within their level.
  const about = (rows: Row[], topic: Topic): PublicPhrase[] =>
    rows
      .filter((r) => r.topics.includes(topic))
      .sort((a, b) => a.level.localeCompare(b.level) || +(a.topics[0] !== topic) - +(b.topics[0] !== topic) || a.position - b.position)
      .map(({ level, topics, example, lexemes: l }) => ({
        level, topics, text: l.text, meaning: l.lexeme_glosses[0]?.gloss ?? null, audio: fileUrl(l.audio),
        example: example ?? null, exampleMeaning: l.lexeme_glosses[0]?.example ?? null,
      }));
  return TOPICS.map((topic) => ({
    topic,
    phrases: about(phrases, topic),
    words: about(words, topic),
    total: counts.data.filter((c) => c.topic === topic && edition.stories.levels.includes(c.level)).reduce((n, c) => n + c.total, 0),
  })).filter((t) => t.phrases.length >= 8);
}

/** The free phrases of one level, grouped by their main topic, so each phrase stands there once; [] with too few. */
export async function publicLevelPhrases(editionSlug: string, level: string): Promise<{ topic: Topic; phrases: PublicPhrase[] }[]> {
  const groups = (await publicTopics(editionSlug))
    .map(({ topic, phrases }) => ({ topic, phrases: phrases.filter((p) => p.level === level && p.topics[0] === topic) }))
    .filter((g) => g.phrases.length);
  return groups.reduce((n, g) => n + g.phrases.length, 0) >= 8 ? groups : [];
}

export interface TeacherPage {
  code: string;
  name: string;
  intro: string | null;
  videos: { id: string; title: string; tall: boolean }[];
}

/**
 * A partner's page with video lessons (docs/partners.md), or null: no such partner, not looked at by the owner yet, no
 * videos, or a partner of another edition. Kept for a minute, so a teacher sees a new lesson almost at once.
 */
export async function teacherPage(editionSlug: string, code: string): Promise<TeacherPage | null> {
  "use cache";
  cacheLife("minutes");
  if (!/^p-[a-z0-9-]{1,28}$/.test(code)) return null;
  const { data, error } = await server().rpc("partner_page", { p_code: code });
  if (error) throw error;
  const page = data as (TeacherPage & { edition: string }) | null;
  if (page?.edition !== editionSlug) return null;
  const videos = await Promise.all(page.videos.map(async (v) => ({ ...v, tall: await isUpright(v.id).catch(() => false) })));
  return { ...page, videos };
}

/** Whether a YouTube video was filmed upright; YouTube tells its shape when asked for it as a Short. Never changes. */
async function isUpright(id: string): Promise<boolean> {
  "use cache";
  cacheLife("max");
  const answer = await fetch(`https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(`https://www.youtube.com/shorts/${id}`)}`, {
    signal: AbortSignal.timeout(3000),
  });
  if (!answer.ok) throw new Error(`YouTube ${answer.status}`);
  const { width, height } = (await answer.json()) as { width: number; height: number };
  return height > width;
}
