import type { SupabaseClient } from "@supabase/supabase-js";

/** The teacher a learner belongs to, when that teacher has a public page with video lessons (docs/partners.md). */
export interface MyTeacher {
  code: string;
  name: string;
  edition: string;
}

/** Server only: which partner someone belongs to is not readable for learners themselves. */
export async function teacherOf(db: SupabaseClient, userId: string): Promise<MyTeacher | null> {
  const { data } = await db.from("partner_students").select("partners(code)").eq("user_id", userId).maybeSingle();
  const code = (data?.partners as unknown as { code: string } | null)?.code;
  if (!code) return null;
  // The same question as the page itself asks: null while it is not public or has no videos.
  const { data: page } = await db.rpc("partner_page", { p_code: code });
  return page ? { code: page.code, name: page.name, edition: page.edition } : null;
}
