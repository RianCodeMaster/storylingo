import { isOwner, type OwnerAction, ownerAct, ownerOverview, signedInRecently } from "@/lib/owner";
import { admin, learnerOf } from "@/lib/payments";

/** The owner's page (lib/owner.ts). Anyone else gets a 401 or 403 and nothing more. */

const reply = (body: unknown, status = 200) =>
  Response.json(body, { status, headers: { "Cache-Control": "private, no-store" } });

/** The answer for whoever may not be here, or null: the owner, signed in with a code less than 12 hours ago. */
async function refuse(request: Request): Promise<Response | null> {
  const user = await learnerOf(request);
  if (!user || user.is_anonymous) return reply({ error: "login" }, 401);
  if (!isOwner(user)) return reply({ error: "not-owner" }, 403);
  const token = request.headers.get("authorization")!.replace(/^Bearer\s+/i, "");
  return signedInRecently(token) ? null : reply({ error: "login-again" }, 401);
}

/** GET /api/beheer?days=30: the four lists. */
export async function GET(request: Request) {
  const refused = await refuse(request);
  if (refused) return refused;
  const days = Number(new URL(request.url).searchParams.get("days"));
  const since = days > 0 && days <= 3650 ? new Date(Date.now() - days * 86_400_000).toISOString() : null;
  try {
    return reply(await ownerOverview(admin(), since));
  } catch (e) {
    console.error("beheer", e);
    return reply({ error: "failed" }, 500);
  }
}

/** POST /api/beheer with one OwnerAction: give Plus, take a gift back, a teacher's video page public or not. */
export async function POST(request: Request) {
  const refused = await refuse(request);
  if (refused) return refused;
  try {
    const done = await ownerAct(admin(), (await request.json()) as OwnerAction);
    return reply({ done }, done ? 200 : 400);
  } catch (e) {
    console.error("beheer", e);
    return reply({ error: "failed" }, 500);
  }
}
