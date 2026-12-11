import { admin } from "@/lib/payments";
import { landing } from "@/lib/reminders";

/**
 * The link in the first mail (docs/herinneringen.md): from now on this sign-up gets reminders. Back to the exam's
 * page, which says so (components/ExamReminders.tsx reads ?reminders=on).
 */
export async function GET(request: Request) {
  const token = new URL(request.url).searchParams.get("t") ?? "";
  if (!/^[0-9a-f-]{36}$/i.test(token)) return landing(request, null, "unknown");
  const db = admin();
  const { data } = await db.from("exam_reminders").select("edition, exam, confirmed_at").eq("token", token).maybeSingle();
  if (!data) return landing(request, null, "unknown");
  // A second click changes nothing; a click after stopping turns them on again (the address owner asks for it).
  await db.from("exam_reminders").update({ confirmed_at: data.confirmed_at ?? new Date().toISOString(), stopped_at: null }).eq("token", token);
  return landing(request, data, "on");
}
