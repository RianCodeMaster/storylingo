import type { Edition } from "./editions";
import { type Limits, type Product, plusOf } from "./products";
import { supabase } from "./supabase";
import type { StoryCard } from "./types";

/**
 * The free tier and Plus (docs/plus.md). An edition whose language has a membership product gives without it per
 * level the first stories, phrases and words; with it, everything. There is no limit per day: how long someone studies
 * is up to them. The database enforces what may be read; this file tells the app what to show: locks and counts.
 */
export interface Tier {
  plus: Product | null; // the membership of this edition (null: no limits here at all)
  has: boolean; // the learner has it
  limits: Limits | null; // the limits that apply to this learner (null: none)
}

export function tierOf(edition: Edition, owned: Set<string>): Tier {
  const plus = plusOf(edition);
  const has = !!plus && owned.has(plus.slug);
  return { plus, has, limits: plus && !has ? plus.free : null };
}

/** A story the learner cannot open: a pack they do not have, or outside the free part without Plus. */
export const isLocked = (story: StoryCard, tier: Tier, owned: Set<string>) =>
  story.product ? !owned.has(story.product) : !story.free && !!tier.limits;

/** The start of today on this device (the database counts from midnight in Central Europe, where learners live). */
export const todayStart = () => {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d.toISOString();
};

export interface Usage {
  newPhrases: number; // phrases practised today for the first time
  newWords: number; // words of the word trainer practised today for the first time
  reviews: number; // word review cards answered today (not counting new phrases or words)
}

/**
 * What the learner did today. New phrases, new words and reviews count per target
 * language (target): learning German words today does not use up the Spanish ones.
 */
export async function usageToday(target: string): Promise<Usage> {
  const since = todayStart();
  const sb = supabase();
  const { data: today, error: e } = await sb
    .from("reviews")
    .select("lexeme_id, lexemes!inner ( language_code, phrases ( level ), words ( level ) )")
    .eq("lexemes.language_code", target)
    .gte("created_at", since);
  if (e) throw e;

  // A phrase or list word is new today when it has no review before today.
  const ids = (section: "phrases" | "words") =>
    [...new Set(today.filter((r) => inSection(r.lexemes, section)).map((r) => r.lexeme_id as string))];
  const phraseIds = ids("phrases");
  const wordIds = ids("words");
  let older = new Set<string>();
  if (phraseIds.length || wordIds.length) {
    const { data, error } = await sb
      .from("reviews")
      .select("lexeme_id")
      .in("lexeme_id", [...phraseIds, ...wordIds])
      .lt("created_at", since);
    if (error) throw error;
    older = new Set(data.map((r) => r.lexeme_id as string));
  }
  const freshPhrases = phraseIds.filter((id) => !older.has(id));
  const freshWords = wordIds.filter((id) => !older.has(id));
  const fresh = new Set([...freshPhrases, ...freshWords]);
  return {
    newPhrases: freshPhrases.length,
    newWords: freshWords.length,
    reviews: today.filter((r) => !fresh.has(r.lexeme_id as string)).length,
  };
}

function inSection(lexeme: unknown, section: "phrases" | "words"): boolean {
  const l = (Array.isArray(lexeme) ? lexeme[0] : lexeme) as Record<string, unknown> | null;
  const p = l?.[section];
  return Array.isArray(p) ? p.length > 0 : !!p;
}
