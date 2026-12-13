import { type NextRequest, NextResponse } from "next/server";
import { EDITIONS, isEdition, showsEverything } from "@/lib/editions";
// Per video code, what the video showed (docs/campagnes.md): a story video → that story, a phrase video → phrases.
import VIDEO_GOALS from "@/lib/video-codes.json";

import { EDITION_COOKIE, EDITION_COOKIE_AGE, EDITION_FOR, guessBase, isBase, LANG_HEADER } from "@/lib/visitor";

/** What people type when they look for the login page; it is at /login. */
const LOGIN_WORDS = new Set(["inloggen", "signin", "sign-in", "log-in", "account"]);

/** An edition a visitor may be sent to: one that exists and is not a draft (drafts only while developing). */
const open = (slug: string | undefined): slug is string =>
  isEdition(slug) && (EDITIONS[slug].status !== "draft" || showsEverything());

/**
 * Where someone goes who did not say which edition (qissio.com itself, a video code without a line):
 * 1. the edition they are learning in, in this browser (the cookie);
 * 2. their browser's language, but English only weakly: in a country with its own base language (the Netherlands,
 *    Morocco …) that country's language wins, since many there have English Windows or phones;
 * 3. else the English edition.
 */
function guessEdition(request: NextRequest): string {
  const last = request.cookies.get(EDITION_COOKIE)?.value;
  if (open(last)) return last;
  return EDITION_FOR[guessBase(request.headers.get("accept-language"), request.headers.get("x-vercel-ip-country"))];
}

/** A guess depends on the language, the country and the cookie: caches must never share it between visitors. */
function guessed(url: URL): NextResponse {
  const response = NextResponse.redirect(url, 307);
  response.headers.set("Vary", "Accept-Language, Cookie");
  response.headers.set("Cache-Control", "private, no-store");
  return response;
}

/**
 * - qissio.com itself: someone who is learning in an edition goes straight back to it (keeping campaign parameters);
 *   everyone else gets the landing page (app/(hub)/page.tsx), where they choose the language they speak and the one
 *   they want to learn. Its language depends on the browser, so no cache may share it between visitors.
 * - /nl/story/123 (old links) becomes /duits/story/123. A bare language code without an edition (/fr, /no: guessed
 *   addresses, or left over from the domain's earlier life) goes to qissio.com itself instead of a 404.
 * - /v/<code>: a short address shown in a video, see videoCode().
 * - an address an edition has moved (`moved` in content/editions, e.g. a removed track): on to where it lives now.
 * - any page of the edition someone learns in: that memory (EDITION_COOKIE, lib/visitor.ts) lasts another year.
 */
export async function proxy(request: NextRequest) {
  const [, first, ...rest] = request.nextUrl.pathname.split("/");
  if (first === "v") return videoCode(request, rest[0]);
  if (LOGIN_WORDS.has(first) && !rest.some(Boolean)) {
    request.nextUrl.pathname = "/login";
    return NextResponse.redirect(request.nextUrl, 308);
  }
  // A page outside the editions in a chosen language (/?lang=ar, /partners?lang=nl): the layout cannot read the
  // address, so it gets the language as a header.
  const lang = request.nextUrl.searchParams.get("lang");
  const asked = isBase(lang);
  const headers = new Headers(request.headers);
  if (asked) headers.set(LANG_HEADER, lang);
  else headers.delete(LANG_HEADER);
  const withLang = NextResponse.next({ request: { headers } });
  if (!first) {
    const last = request.cookies.get(EDITION_COOKIE)?.value;
    if (open(last) && !request.nextUrl.searchParams.has("choose") && !asked) {
      request.nextUrl.pathname = `/${last}`;
      return guessed(request.nextUrl);
    }
    const response = withLang;
    response.headers.set("Vary", "Accept-Language, Cookie");
    response.headers.set("Cache-Control", "private, no-store");
    return response;
  }
  if (open(first)) {
    const moved = EDITIONS[first].moved?.[rest.join("/")];
    if (moved) {
      request.nextUrl.pathname = `/${first}/${moved}`;
      return NextResponse.redirect(request.nextUrl, 308);
    }
    if (request.cookies.get(EDITION_COOKIE)?.value !== first) return;
    const response = NextResponse.next();
    response.cookies.set(EDITION_COOKIE, first, {
      path: "/", maxAge: EDITION_COOKIE_AGE, sameSite: "lax", secure: process.env.NODE_ENV === "production",
    });
    return response;
  }
  const edition = EDITION_FOR[first];
  if (!edition) {
    if (!/^[a-z]{2}$/.test(first) || rest.some(Boolean)) return withLang;
    request.nextUrl.pathname = "/";
    return NextResponse.redirect(request.nextUrl);
  }
  request.nextUrl.pathname = ["", edition, ...rest].join("/");
  return NextResponse.redirect(request.nextUrl);
}

// Short video codes (docs/campagnes.md): links in TikTok captions and Shorts descriptions cannot be clicked, so a
// video shows a short address that viewers type over, and that address carries the video as its campaign.
const VIDEO_CODE = /^[a-z0-9-]{1,30}$/;
// The same video on another platform: "a01-fb" is video a01 (its line in video-codes.json) but its own campaign,
// so the funnel shows per video per platform where visitors came from.
const PLATFORM_SUFFIX = /-(tt|yt|fb|ig)$/;

/** One line of lib/video-codes.json: which edition (and track) the video is for, and what it showed. */
interface VideoGoal {
  edition: string; // the edition the video was made for (almanya, duits, spaans, …)
  track?: string; // a way into that edition, such as "werken"
  page?: string; // a page of that edition to open instead of its start, such as "exam/dtz"
  story?: string; // a story video: that story's slug
  start?: string; // "phrases": a phrase video
  topic?: string; // with start phrases: the topic it was about (health, work, …)
}

/**
 * /v/c05 → /almanya?utm_source=video&utm_campaign=c05: lib/video-codes.json says per code which edition and track
 * the video was made for and what comes first on the welcome. The same for every edition: nothing here belongs to
 * one language pair. A code without a line (or a malformed one) goes, like qissio.com itself, to the edition in the
 * visitor's own language; a code that at least looks like one is still counted as its campaign.
 */
async function videoCode(request: NextRequest, code: string | undefined) {
  const url = request.nextUrl.clone();
  url.search = "";
  const clean = (code ?? "").trim().toLowerCase();
  const valid = VIDEO_CODE.test(clean);
  const goals = VIDEO_GOALS as Record<string, VideoGoal>;
  const goal: Partial<VideoGoal> =
    (valid && (goals[clean] ?? goals[clean.replace(PLATFORM_SUFFIX, "")] ?? (await partnerGoal(clean)))) || {};
  const edition = open(goal.edition) ? goal.edition : guessEdition(request);
  const inside = goal.edition === edition ? (goal.page ?? goal.track) : undefined;
  url.pathname = inside ? `/${edition}/${inside}` : `/${edition}`;
  if (valid) {
    url.searchParams.set("utm_source", "video");
    url.searchParams.set("utm_campaign", clean);
    // What the video showed comes first on the welcome (Home): its own story, or the phrases (of its topic).
    if (goal.story) url.searchParams.set("story", goal.story);
    if (goal.start) url.searchParams.set("start", goal.start);
    if (goal.topic) url.searchParams.set("topic", goal.topic);
  }
  // Without a line the edition was guessed (per visitor); with one it is fixed. Temporary either way, so a code can
  // later point somewhere else without browsers holding on to the old answer.
  return goal.edition ? NextResponse.redirect(url, 307) : guessed(url);
}

/**
 * A partner's link (docs/partners.md): partners sign up themselves, so their codes are not in video-codes.json but in
 * the database, with the edition their students learn and, if they have video lessons, their own page there. Asked
 * with the publishable key, like any visitor could.
 */
async function partnerGoal(code: string): Promise<Partial<VideoGoal> | null> {
  if (!code.startsWith("p-")) return null;
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_LOCAL_URL || "http://127.0.0.1:54321";
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!key) return null;
  try {
    const response = await fetch(`${base}/rest/v1/rpc/partner_goal`, {
      method: "POST",
      headers: { apikey: key, "Content-Type": "application/json" },
      body: JSON.stringify({ p_code: code }),
      signal: AbortSignal.timeout(2000),
    });
    return response.ok ? ((await response.json()) as Partial<VideoGoal> | null) : null;
  } catch {
    return null; // the link still works: it goes to the visitor's own language and still counts as the partner's
  }
}

export const config = {
  // Not for Next.js internals, the Supabase proxy (/sb) or files such as /icon.svg and the manifest.
  matcher: ["/((?!_next|sb|.*\\..*|manifest.webmanifest).*)"],
};
