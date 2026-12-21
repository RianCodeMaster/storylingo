import type { Edition } from "./editions";
import { showsEverything } from "./editions";
import products from "./products.json";
import { supabase } from "./supabase";

/**
 * Every product, generated from content/products/*.yaml by `storylingo.py sync` (never edit products.json by hand).
 * A product is something on top of an edition; its kind says what the app does with it (docs/producten.md).
 * What is shown is decided here, what may be read is decided by the database (only owners can read its stories).
 */
export interface Price {
  amount: number;
  currency: string;
  interval: "month" | "year" | null;
  /** During an offer: the normal price, shown struck through until the product's offer_until has passed. */
  was: number | null;
}

/** What is free without the membership (Plus) of a language: per level. Never a limit per day: how long someone studies is up to them. */
export interface Limits {
  stories_per_level: number;
  stories_also: string[]; // stories (slugs) that are free besides those
  phrases_per_level: number;
  phrases_per_topic: number; // and per level the first of every topic
  words_per_level: number; // the word trainer, like the phrases
  words_per_topic: number;
}

export interface Product {
  slug: string;
  status: "draft" | "coming" | "live";
  kind: "stories" | "membership" | "phrases" | "exam";
  editions: string[];
  tracks: string[];
  exams: string[]; // exams whose training page shows it
  visibility: "everyone" | "owners";
  prices: Price[];
  tags: string[];
  free: Limits | null;
  free_items: number; // kind exam: per part the first items that are free without it
  texts: Record<string, { title: string; text: string; icon: string; perks: string[] }>;
  /** The last day of an offer ("2027-01-16"), or null. Whoever subscribes until then keeps the offer price. */
  offer_until: string | null;
  /** A membership: how much its target language has now, counted by sync from the content (null otherwise). */
  counts: { stories: number; phrases: number; words: number; levels: string } | null;
}

export const PRODUCTS = products as Record<string, Product>;

/**
 * The products of an edition this learner gets to see: what they have, plus what is offered to everyone (coming or
 * for sale). A draft only for the owner while developing; an owners-only product only once someone has it.
 */
export function visibleProducts(edition: Edition, owned: Set<string>): Product[] {
  return Object.values(PRODUCTS).filter(
    (p) =>
      p.editions.includes(edition.slug) &&
      (owned.has(p.slug) ||
        (p.status === "draft" ? showsEverything() : p.visibility === "everyone")),
  );
}

/** The products a track's welcome shows (the exam ad's page shows the exam training). */
export const trackProducts = (edition: Edition, track: string, owned: Set<string>) =>
  visibleProducts(edition, owned).filter((p) => p.tracks.includes(track));

/** The products an exam's training page shows (its waitlist or its offer), whatever their visibility elsewhere. */
export const examProducts = (edition: Edition, exam: string, owned: Set<string>) =>
  Object.values(PRODUCTS).filter(
    (p) =>
      p.editions.includes(edition.slug) &&
      p.exams.includes(exam) &&
      (owned.has(p.slug) || p.status !== "draft" || showsEverything()),
  );

/** What this learner has now: active purchases that have not run out. */
export async function ownedProducts(): Promise<Set<string>> {
  const { data, error } = await supabase()
    .from("purchases")
    .select("product, valid_until")
    .eq("status", "active");
  if (error) throw error;
  const now = Date.now();
  return new Set(data.filter((p) => !p.valid_until || Date.parse(p.valid_until) > now).map((p) => p.product as string));
}

/**
 * The membership (Plus) of an edition, if it has one that is not a draft. Only then do the free limits apply (the
 * database follows the same rule: free_limit() ignores draft memberships).
 */
export const plusOf = (edition: Edition) =>
  Object.values(PRODUCTS).find((p) => p.kind === "membership" && p.editions.includes(edition.slug) && p.status !== "draft") ??
  null;

/**
 * A product's perks in one base language, with what a membership opens up filled in ({stories}, {phrases},
 * {words}, {levels}): the numbers come from the content, so they grow with it and are written the learner's way.
 */
export function perksOf(product: Product, lang: string): string[] {
  const counts = product.counts;
  const number = new Intl.NumberFormat(lang);
  return (product.texts[lang]?.perks ?? []).map((perk) =>
    perk.replace(/\{(stories|phrases|words|levels)\}/g, (all, key: "stories" | "phrases" | "words" | "levels") =>
      !counts ? all : key === "levels" ? counts.levels : number.format(counts[key]),
    ),
  );
}

/** "19,00 €" or "٥٫٠٠ €" in the learner's language, with "/ month" added by the caller for a subscription. */
export function formatPrice(price: Price, lang: string): string {
  return new Intl.NumberFormat(lang, { style: "currency", currency: price.currency.toUpperCase() }).format(price.amount / 100);
}

/**
 * Whether a product's offer still runs today (through the whole last day, in the learner's own time). While it runs,
 * its prices with `was` show the normal price struck through; afterwards they show as plain prices.
 */
export function offerRuns(product: Product, now = new Date()): boolean {
  if (!product.offer_until || !product.prices.some((p) => p.was)) return false;
  const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
  return today <= product.offer_until;
}

/** The normal price of a price during a running offer ("8,49 €"), or null: what is shown struck through. */
export const wasPrice = (product: Product, price: Price, lang: string): string | null =>
  price.was && offerRuns(product) ? formatPrice({ ...price, amount: price.was }, lang) : null;

/** The last day of the offer in the learner's language ("16 januari", "16 يناير"). */
export const offerDay = (product: Product, lang: string): string =>
  product.offer_until
    ? new Intl.DateTimeFormat(lang, { day: "numeric", month: "long", timeZone: "UTC" }).format(new Date(`${product.offer_until}T12:00:00Z`))
    : "";

/**
 * An exam's paid training (kind exam, docs/dtz.md): the product for sale in this edition that opens the whole of
 * `exam`, or null when there is none (then nothing of the exam is locked).
 */
export const examOffer = (edition: Edition, exam: string): Product | null =>
  Object.values(PRODUCTS).find(
    (p) => p.kind === "exam" && p.status === "live" && p.prices.length > 0 && p.exams.includes(exam) && p.editions.includes(edition.slug),
  ) ?? null;

/** Whether this learner has the whole training of an exam: an exam product that opens it, or Plus of its language. */
export function examOpen(edition: Edition, exam: string, owned: Set<string>): boolean {
  const plus = plusOf(edition);
  if (plus && owned.has(plus.slug)) return true;
  return Object.values(PRODUCTS).some((p) => p.kind === "exam" && p.exams.includes(exam) && owned.has(p.slug));
}

/**
 * Whether a product's own page is for this learner: what the start screen shows (visibleProducts), and an exam
 * training for sale, which is offered from inside the exam rather than as a tile.
 */
export const offeredHere = (edition: Edition, owned: Set<string>, slug: string) =>
  visibleProducts(edition, owned).some((p) => p.slug === slug) ||
  Object.values(PRODUCTS).some((p) => p.slug === slug && p.kind === "exam" && p.status === "live" && p.editions.includes(edition.slug));
