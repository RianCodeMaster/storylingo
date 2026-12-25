import { admin } from "@/lib/payments";

/**
 * Feedback from the end screen of a browser game (docs/spel-alba.md). The game lives on its own host, so this answers
 * that host only (CORS). It posts { game, part, lang, level, rating, text }: no account, no e-mail. Anyone could post
 * here, so everything is checked and kept small, and at most 500 answers a day are kept.
 */

const ALLOWED = [/^https:\/\/spel\.qissio\.com$/, /^https:\/\/([a-z0-9-]+\.)?qissio-spel\.pages\.dev$/, /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/];
const LEVELS = new Set(["A1", "A2", "B1", "B2", "C1", "C2"]);
const PER_DAY = 500;

function headers(request: Request): Record<string, string> {
  const origin = request.headers.get("origin") ?? "";
  if (!ALLOWED.some((a) => a.test(origin))) return {};
  return {
    "Access-Control-Allow-Origin": origin,
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Access-Control-Max-Age": "86400",
    Vary: "Origin",
  };
}

const answer = (request: Request, body: unknown, status = 200) =>
  Response.json(body, { status, headers: { ...headers(request), "Cache-Control": "no-store" } });

/** The browser asks first whether the game's host may post here. */
export function OPTIONS(request: Request) {
  return new Response(null, { status: 204, headers: headers(request) });
}

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) return answer(request, { error: "json" }, 400);
  const game = typeof body.game === "string" ? body.game : "";
  const part = Number(body.part);
  const lang = typeof body.lang === "string" ? body.lang : "";
  const level = typeof body.level === "string" && LEVELS.has(body.level) ? body.level : null;
  const rating = Number(body.rating);
  const text = typeof body.text === "string" ? body.text.trim().slice(0, 1000) : "";
  if (!/^[a-z0-9-]{1,30}$/.test(game) || !Number.isInteger(part) || part < 1 || part > 99 || !/^[a-z]{2}$/.test(lang)) {
    return answer(request, { error: "game" }, 400);
  }
  if (![1, 2, 3].includes(rating)) return answer(request, { error: "rating" }, 400);

  const db = admin();
  const since = new Date(Date.now() - 86_400_000).toISOString();
  const { count, error: countError } = await db.from("game_feedback").select("id", { count: "exact", head: true }).gt("created_at", since);
  if (countError) {
    console.warn("game feedback not counted", countError.message);
    return answer(request, { error: "server" }, 500);
  }
  if ((count ?? 0) >= PER_DAY) return answer(request, { error: "later" }, 429);

  const { error } = await db.from("game_feedback").insert({ game, part, lang, level, rating, text: text || null });
  if (error) {
    console.warn("game feedback not saved", error.message);
    return answer(request, { error: "server" }, 500);
  }
  return answer(request, { saved: true });
}
