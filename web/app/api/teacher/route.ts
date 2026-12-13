import { admin, json, learnerOf } from "@/lib/payments";
import { teacherOf } from "@/lib/teacher";

/** GET /api/teacher: the caller's own teacher (lib/teacher.ts), for the start screen's link to their lessons, or null. */
export async function GET(request: Request) {
  const user = await learnerOf(request);
  if (!user) return json({ error: "login" }, 401);
  return json(await teacherOf(admin(), user.id));
}
