import { answer, gameFields, preflight } from "@/lib/game-api";
import { admin } from "@/lib/payments";

/**
 * How far players get in a browser game (docs/spel-alba.md). The game posts { game, part, lang, level, play, step,
 * source } once per step: `play` is a random code made when the page opens (memory only, no cookie), `step` one of
 * STEPS, `source` the utm_source of the game's address. No account, no e-mail. A step counts once per play, and at
 * most 5000 signals a day are kept.
 */

/** Loading steps: they also carry elapsed_ms (since the page started loading) and touch (coarse pointer). */
const STARTUP = new Set(["ready", "intent", "load_error"]);
const STEPS = new Set(["open", "play", "talk", "answer", "done", "plus", ...STARTUP]);
const PER_DAY = 5000;

export const OPTIONS = preflight;

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) return answer(request, { error: "json" }, 400);
  const fields = gameFields(body);
  if (!fields) return answer(request, { error: "game" }, 400);
  const play = typeof body.play === "string" ? body.play : "";
  const step = typeof body.step === "string" ? body.step : "";
  const raw = typeof body.source === "string" ? body.source.trim().toLowerCase().slice(0, 40) : "";
  const source = /^[a-z0-9_-]{1,40}$/.test(raw) ? raw : null;
  if (!/^[a-z0-9]{8,32}$/.test(play)) return answer(request, { error: "play" }, 400);
  if (!STEPS.has(step)) return answer(request, { error: "step" }, 400);
  const startup = STARTUP.has(step);
  const ms = body.elapsed_ms;
  const elapsed_ms = startup && typeof ms === "number" && Number.isInteger(ms) && ms >= 0 && ms <= 2_147_483_647 ? ms : null;
  const touch = startup && typeof body.touch === "boolean" ? body.touch : null;

  const db = admin();
  const since = new Date(Date.now() - 86_400_000).toISOString();
  const { count, error: countError } = await db.from("game_events").select("id", { count: "exact", head: true }).gt("created_at", since);
  if (countError) {
    console.warn("game event not counted", countError.message);
    return answer(request, { error: "server" }, 500);
  }
  if ((count ?? 0) >= PER_DAY) return answer(request, { error: "later" }, 429);

  const { error } = await db
    .from("game_events")
    .upsert({ ...fields, play, step, source, elapsed_ms, touch },{ onConflict: "play,step", ignoreDuplicates: true });
  if (error) {
    console.warn("game event not saved", error.message);
    return answer(request, { error: "server" }, 500);
  }
  return answer(request, { saved: true });
}
