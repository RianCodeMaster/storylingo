import { answer, gameFields, preflight } from "@/lib/game-api";
import { admin } from "@/lib/payments";

/**
 * Feedback from the end screen of a browser game (docs/spel-alba.md). It posts { game, part, lang, level, rating, text }:
 * no account, no e-mail. Anyone could post here, so everything is checked and kept small, and at most 500 answers a
 * day are kept.
 */

const PER_DAY = 500;

export const OPTIONS = preflight;

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) return answer(request, { error: "json" }, 400);
  const fields = gameFields(body);
  if (!fields) return answer(request, { error: "game" }, 400);
  const rating = Number(body.rating);
  const text = typeof body.text === "string" ? body.text.trim().slice(0, 1000) : "";
  if (![1, 2, 3].includes(rating)) return answer(request, { error: "rating" }, 400);

  const db = admin();
  const since = new Date(Date.now() - 86_400_000).toISOString();
  const { count, error: countError } = await db.from("game_feedback").select("id", { count: "exact", head: true }).gt("created_at", since);
  if (countError) {
    console.warn("game feedback not counted", countError.message);
    return answer(request, { error: "server" }, 500);
  }
  if ((count ?? 0) >= PER_DAY) return answer(request, { error: "later" }, 429);

  const { error } = await db.from("game_feedback").insert({ ...fields, rating, text: text || null });
  if (error) {
    console.warn("game feedback not saved", error.message);
    return answer(request, { error: "server" }, 500);
  }
  return answer(request, { saved: true });
}
