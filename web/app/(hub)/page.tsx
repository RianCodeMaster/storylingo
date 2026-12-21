import type { Metadata } from "next";
import { headers } from "next/headers";
import { Landing, type LandingEdition, type LandingTexts } from "@/components/Landing";
import ar from "@/dictionaries/ar.json";
import en from "@/dictionaries/en.json";
import nl from "@/dictionaries/nl.json";
import { publicEditions, publicStories, publicStory } from "@/lib/catalog";
import { legalTitle } from "@/components/Legal";
import { direction, LANGUAGES, script } from "@/lib/locales";
import { formatPrice, offerDay, offerRuns, perksOf, plusOf, wasPrice } from "@/lib/products";
import { shareCard, siteUrl } from "@/lib/site";
import { EDITION_FOR, isBase, LANG_HEADER, pageBase } from "@/lib/visitor";

/**
 * qissio.com itself: the landing page for everyone who did not come through an edition's address (returning visitors
 * go straight back to their edition, see proxy.ts). It opens in the language the browser suggests and starts with the
 * two choices that matter: the language you speak and the one you want to learn. Below, server-rendered so search
 * engines read it, why it works, the plans and the questions. Built from the editions, products and dictionaries
 * alone: a new edition or base language shows up here without a change.
 */

const DICTS: Record<string, typeof en> = { ar, en, nl };

// Rendered per visitor (the language comes from their browser), never prerendered.
export const instant = false;
const PRINCIPLES = ["input", "bizarre", "picture", "speak", "timing"] as const;

async function visitorBase(): Promise<string> {
  const base = pageBase(await headers());
  return DICTS[base] ? base : "en";
}

/**
 * One address per language (/?lang=ar), so each is found by people who search in it; plain qissio.com is for everyone
 * else and opens in the browser's language.
 */
const LANDING_LANGUAGES = { "x-default": "/", ...Object.fromEntries(Object.keys(DICTS).map((l) => [l, `/?lang=${l}`])) };

export async function generateMetadata(): Promise<Metadata> {
  const base = await visitorBase();
  const canonical = isBase((await headers()).get(LANG_HEADER)) ? `/?lang=${base}` : "/";
  const t = DICTS[base].landing;
  return {
    metadataBase: new URL(siteUrl()),
    title: t.metaTitle,
    description: t.metaDescription,
    alternates: { canonical, languages: LANDING_LANGUAGES },
    openGraph: shareCard(base, EDITION_FOR[base], { title: t.metaTitle, description: t.metaDescription }),
  };
}

/** Per edition what the landing page shows: its plans in its own base language, priced in that language's format. */
async function landingEditions(): Promise<LandingEdition[]> {
  const editions = publicEditions()
    .filter((e) => DICTS[e.base])
    .sort((a, b) => a.base.localeCompare(b.base) || a.target.localeCompare(b.target));
  return Promise.all(
    editions.map(async (e) => {
      const plus = plusOf(e);
      const month = plus?.prices.find((p) => p.interval === "month");
      const year = plus?.prices.find((p) => p.interval === "year");
      return {
        slug: e.slug,
        base: e.base,
        target: e.target,
        name: e.name,
        tagline: e.tagline,
        color: e.color,
        plus:
          plus && month && year
            ? {
                href: `/${e.slug}/p/${plus.slug}`,
                month: formatPrice(month, e.base),
                year: formatPrice(year, e.base),
                // What a year saves against twelve months, as a whole percentage.
                save: Math.round(100 * (1 - year.amount / (12 * month.amount))),
                // A launch price: the normal prices struck through, and the offer said plainly in this language.
                monthWas: wasPrice(plus, month, e.base),
                yearWas: wasPrice(plus, year, e.base),
                offer: offerRuns(plus) ? DICTS[e.base].plus.offer.replace("{date}", offerDay(plus, e.base)) : null,
                text: plus.texts[e.base]?.text ?? "",
                perks: perksOf(plus, e.base),
              }
            : null,
        free: plus?.free
          ? { stories: plus.free.stories_per_level, phrases: plus.free.phrases_per_level, words: plus.free.words_per_level }
          : null,
        ...(await showcase(e.slug)),
      };
    }),
  );
}

const firstSentence = (text: string | null | undefined) => text?.split(/(?<=[.!?؟])\s/)[0] ?? "";

/**
 * What the front page shows of an edition: its first free story as a small piece of the app (picture, first sentence,
 * three words) and six free stories. Without stories, or with the database away, the page simply leaves them out.
 */
async function showcase(slug: string): Promise<Pick<LandingEdition, "sample" | "stories">> {
  try {
    const free = (await publicStories(slug)).filter((s) => s.free && s.cover);
    const story = free[0] && (await publicStory(slug, free[0].slug));
    const scene = story?.scenes[0];
    return {
      sample: story && scene
        ? {
            title: story.title, level: story.level, cover: story.cover!,
            text: firstSentence(scene.text), translation: firstSentence(scene.translation),
            words: story.words.filter((w) => w.gloss).slice(0, 3) as { text: string; gloss: string }[],
          }
        : null,
      stories: free.slice(0, 6).map(({ slug, title, level, summary, cover }) => ({ slug, title, level, summary, cover: cover! })),
    };
  } catch (e) {
    console.error("landing showcase", slug, e);
    return { sample: null, stories: [] };
  }
}

function landingTexts(base: string): LandingTexts {
  const d = DICTS[base];
  return {
    baseName: LANGUAGES[base].name,
    dir: direction(base) === "rtl" ? "rtl" : "ltr",
    script: script(base),
    target: d.seo.lang,
    t: d.landing,
    login: d.account.login,
    account: d.account.title,
    allStories: d.seo.allStories,
    partners: { badge: d.partners.badge, title: d.partners.h1 },
    legal: { terms: legalTitle(base, "terms"), privacy: legalTitle(base, "privacy") },
    why: d.welcome.why,
    method: d.welcome.method,
    principles: PRINCIPLES.map((k) => d.welcome.principles[k]),
  };
}

export default async function LandingPage({ searchParams }: { searchParams: Promise<Record<string, string | string[]>> }) {
  const base = await visitorBase();
  const editions = await landingEditions();
  const texts = Object.fromEntries([...new Set(editions.map((e) => e.base))].map((b) => [b, landingTexts(b)]));
  const query = new URLSearchParams(
    Object.entries(await searchParams).flatMap(([k, v]) => (Array.isArray(v) ? v.map((x) => [k, x]) : [[k, v]])),
  ).toString();
  const t = DICTS[base].landing;
  const site = siteUrl();
  // For search engines: who we are, the site, and the questions with their answers (FAQ rich results).
  const jsonLd = [
    { "@context": "https://schema.org", "@type": "Organization", name: "Qissio", url: site, logo: `${site}/icon.svg` },
    { "@context": "https://schema.org", "@type": "WebSite", name: "Qissio", url: site, inLanguage: base },
    {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: t.faq.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
    },
  ];
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <Landing editions={editions} texts={texts} initialBase={base} query={query} />
    </>
  );
}
