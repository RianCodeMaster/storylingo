import editions from "./editions.json";

/**
 * Every edition, generated from content/editions/*.yaml by `storylingo.py sync` (never edit editions.json by hand).
 * An edition is the app as one niche sees it, at its own address: it fixes the base language (texts around the
 * story) and the target language (the stories), and brings its own name, welcome texts and color.
 */
/**
 * One way into an edition for one niche, at /<edition>/<track> (docs/campagnes.md): its own welcome and search texts,
 * the level chosen on arrival and the story tags shown first. Everything after the welcome is the edition itself.
 */
export interface Track {
  slug: string;
  title: string;
  description: string;
  tagline: string;
  intro: string;
  level: string | null;
  prefer: string[];
}

export interface Edition {
  slug: string;
  status: "draft" | "beta" | "live";
  base: string;
  target: string;
  name: string;
  tagline: string;
  intro: string;
  color: string;
  stories: { tags: string[]; levels: string[] };
  tracks: Track[];
  videos: { id: string; title: string }[]; // Qissio's own lessons on YouTube (app/[edition]/videos)
  game: { url: string; title: string; description: string; lead: string; points: string[] } | null; // a browser game hosted apart, introduced at app/[edition]/game (docs/spel-alba.md)
  moved: Record<string, string>; // old address inside the edition -> where it lives now (proxy.ts)
}

/**
 * Where the edition's game opens (docs/spel-alba.md): its address with the learner's language and the way back to this
 * edition on `origin` (the game's "more in Qissio" cards link there). Null when the edition has no game.
 */
export function gameHref(edition: Edition, origin: string): string | null {
  if (!edition.game) return null;
  const url = new URL(edition.game.url);
  url.searchParams.set("lang", edition.base);
  url.searchParams.set("back", `${origin}/${edition.slug}`);
  return url.toString();
}

export const trackOf = (edition: Edition, slug: string | null | undefined) =>
  edition.tracks.find((t) => t.slug === slug) ?? null;

export const EDITIONS = editions as Record<string, Edition>;
export const isEdition = (slug: string | undefined): slug is string => !!slug && slug in EDITIONS;

/**
 * The editions that teach the same language in another base language, this one included (almanya, duits, german
 * all teach German): what the language switch and the wizard offer. Drafts only while developing.
 */
export const siblingsOf = (edition: Edition): Edition[] =>
  Object.values(EDITIONS)
    .filter((e) => e.target === edition.target && (e.status !== "draft" || showsEverything()))
    .sort((a, b) => a.base.localeCompare(b.base));

/**
 * Whether the owner's view is on: the overview at / and draft editions. On while developing, or with SHOW_EDITIONS=1;
 * off in production, so a learner never finds another edition (each niche is marketed as its own app).
 */
export const showsEverything = () => process.env.NODE_ENV !== "production" || process.env.SHOW_EDITIONS === "1";
