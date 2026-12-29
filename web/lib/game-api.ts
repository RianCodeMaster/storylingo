/**
 * Shared by the routes a browser game posts to (/api/game-feedback, /api/game-event; docs/spel-alba.md). The game lives
 * on its own host, so these answer that host only (CORS), and check the fields every game message carries.
 */

const ALLOWED = [/^https:\/\/spel\.qissio\.com$/, /^https:\/\/([a-z0-9-]+\.)?qissio-spel\.pages\.dev$/, /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/];
const LEVELS = new Set(["A1", "A2", "B1", "B2", "C1", "C2"]);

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

export const answer = (request: Request, body: unknown, status = 200) =>
  Response.json(body, { status, headers: { ...headers(request), "Cache-Control": "no-store" } });

/** The browser asks first whether the game's host may post here. */
export function preflight(request: Request) {
  return new Response(null, { status: 204, headers: headers(request) });
}

/** { game, part, lang, level } from a game's message, or null when one of them is wrong (level may be missing). */
export function gameFields(body: Record<string, unknown>) {
  const game = typeof body.game === "string" ? body.game : "";
  const part = Number(body.part);
  const lang = typeof body.lang === "string" ? body.lang : "";
  const level = typeof body.level === "string" && LEVELS.has(body.level) ? body.level : null;
  if (!/^[a-z0-9-]{1,30}$/.test(game) || !Number.isInteger(part) || part < 1 || part > 99 || !/^[a-z]{2}$/.test(lang)) {
    return null;
  }
  return { game, part, lang, level };
}
