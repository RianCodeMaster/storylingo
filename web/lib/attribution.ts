import type { Arrival } from "./enrollment";
import { supabase } from "./supabase";
import { rememberEdition } from "./visitor";

/**
 * Where a learner came in (docs/campagnes.md): the track of the address (/almanya/b1-examen) and the campaign of the
 * link (?utm_campaign=…&utm_source=…). Only the first touch counts: it is kept in this browser per edition, so
 * someone who first came through an ad and later opens /almanya directly still counts for that ad.
 * Nothing leaves the app: it goes into our own tables (visits, enrollments), no outside tracker.
 */
const KEY = (edition: string) => `storylingo.arrival.${edition}`;
const clean = (value: string | null) => (value ? value.trim().toLowerCase().slice(0, 100) || null : null);

const known = (a: Arrival) => !!(a.track || a.campaign || a.source);

export function arrival(edition: string, track: string | null): Arrival {
  const params = new URLSearchParams(window.location.search);
  const now: Arrival = { track, campaign: clean(params.get("utm_campaign")), source: clean(params.get("utm_source")) };
  try {
    const kept = localStorage.getItem(KEY(edition));
    // The first touch that says something wins: a plain visit to /almanya before the ad does not hide the ad.
    if (kept && (known(JSON.parse(kept) as Arrival) || !known(now))) return JSON.parse(kept) as Arrival;
  } catch {
    // Private windows can refuse storage: then this visit simply counts on its own.
  }
  const first = now;
  try {
    localStorage.setItem(KEY(edition), JSON.stringify(first));
  } catch {
    // See above.
  }
  return first;
}

let touched: Promise<void> | null = null;

/**
 * Resolves once a person touches, scrolls or types on this page. Programs that check links (Meta opens every link of
 * a post several times, in a real browser) never do: before 13 December 2026 they were two thirds of all "visitors".
 */
function person(): Promise<void> {
  touched ??= new Promise((resolve) => {
    const events = ["pointerdown", "touchstart", "wheel", "keydown"] as const;
    const heard = (e: Event) => {
      if (!e.isTrusted) return;
      for (const name of events) window.removeEventListener(name, heard, true);
      resolve();
    };
    for (const name of events) window.addEventListener(name, heard, { capture: true, passive: true });
  });
  return touched;
}

/**
 * The top of the funnel: this learner saw the edition and did something on the page (person(), above). One row per learner and edition (the first visit's time); its
 * track and campaign follow arrival(), which only ever fills in an empty first touch.
 */
export async function recordVisit(userId: string, edition: string, from: Arrival): Promise<void> {
  await person();
  const { error } = await supabase()
    .from("visits")
    .upsert({ user_id: userId, edition, ...from }, { onConflict: "user_id,edition", ignoreDuplicates: !known(from) });
  if (error) console.warn("visit not recorded", error.message);
}

/**
 * Further down the funnel: this learner opened a product page (Plus). Only the first time counts. Someone who landed
 * straight on the product page from an ad gets their visit row here, with that ad as where they came from.
 * (Clicking pay is written by the server, in /api/checkout.)
 */
export async function recordProductSeen(userId: string, edition: string): Promise<void> {
  await recordVisit(userId, edition, arrival(edition, null));
  const { error } = await supabase()
    .from("visits")
    .update({ product_seen_at: new Date().toISOString() })
    .eq("user_id", userId)
    .eq("edition", edition)
    .is("product_seen_at", null);
  if (error) console.warn("product visit not recorded", error.message);
}

/** Whether this learner already asked for the product (then they are thanked instead of asked again). */
export async function onWaitlist(edition: string, product: string): Promise<boolean> {
  const { count } = await supabase()
    .from("waitlist")
    .select("product", { count: "exact", head: true })
    .eq("edition", edition)
    .eq("product", product);
  return !!count;
}

/** Someone wants a product they cannot have yet. */
export async function joinWaitlist(userId: string, edition: string, track: string | null, product: string, email: string) {
  const { error } = await supabase()
    .from("waitlist")
    .upsert({ user_id: userId, edition, track, product, email: email.trim() }, { onConflict: "user_id,edition,product" });
  if (error) throw error;
}

/**
 * Exam practice (supabase/migrations/20261208120000_exam_starts.sql): this learner opened a part of an exam, or one
 * of its items. The training keeps their work in this browser; only this moment goes to the database, so the funnel
 * can count who practised. The first time per part only.
 */
export async function recordExamStart(userId: string, edition: string, exam: string, part: string): Promise<void> {
  rememberEdition(edition);
  const { error } = await supabase()
    .from("exam_starts")
    .upsert({ user_id: userId, edition, exam, part }, { onConflict: "user_id,edition,exam,part", ignoreDuplicates: true });
  if (error) console.warn("exam start not recorded", error.message);
}
