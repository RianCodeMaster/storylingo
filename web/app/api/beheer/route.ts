import { isOwner, ownerOverview } from "@/lib/owner";
import { admin, learnerOf } from "@/lib/payments";

/** GET /api/beheer?days=30: the owner's overview (lib/owner.ts). Anyone else gets a 401 or 403 and nothing more. */
export async function GET(request: Request) {
  const reply = (body: unknown, status = 200) =>
    Response.json(body, { status, headers: { "Cache-Control": "private, no-store" } });
  const user = await learnerOf(request);
  if (!user || user.is_anonymous) return reply({ error: "login" }, 401);
  if (!isOwner(user)) return reply({ error: "not-owner" }, 403);
  const days = Number(new URL(request.url).searchParams.get("days"));
  const since = days > 0 && days <= 3650 ? new Date(Date.now() - days * 86_400_000).toISOString() : null;
  try {
    return reply(await ownerOverview(admin(), since));
  } catch (e) {
    console.error("beheer", e);
    return reply({ error: "failed" }, 500);
  }
}
