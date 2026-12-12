import { admin, json } from "@/lib/payments";
import { dayMail, send, today } from "@/lib/reminders";

// Resend's free plan sends 100 mails a day, login codes included: leave room for those. Raise it with a paid plan.
const MAX_A_DAY = 60;
export const maxDuration = 120;

/**
 * The daily run (docs/herinneringen.md): Vercel's cron calls this every morning (vercel.json) with the CRON_SECRET.
 * Every confirmed, not stopped sign-up whose exam is still ahead and that had no mail today gets today's reminder,
 * if today is one of its days (lib/reminders.ts dueToday). Safe to call twice: last_sent_on keeps it to one a day.
 */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) return json({ error: "auth" }, 401);
  const day = today();
  const db = admin();
  const { data: rows, error } = await db
    .from("exam_reminders")
    .select("id, token, user_id, edition, exam, exam_date, email, sent")
    .not("confirmed_at", "is", null)
    .is("stopped_at", null)
    .gt("exam_date", day)
    .or(`last_sent_on.is.null,last_sent_on.lt.${day}`)
    .order("exam_date") // the nearest exam first: when the day's mails run out, the others wait
    .limit(500);
  if (error) return json({ error: error.message }, 500);

  let sent = 0;
  let skipped = 0;
  let failed = 0;
  for (const r of rows ?? []) {
    if (sent + failed >= MAX_A_DAY) break;
    const { data: bought } = await db.from("purchases").select("product").eq("user_id", r.user_id).eq("status", "active");
    const mail = dayMail(r, day, new Set((bought ?? []).map((b) => b.product as string)));
    if (!mail) {
      skipped++;
      continue;
    }
    if (await send(mail)) {
      sent++;
      await db.from("exam_reminders").update({ last_sent_on: day, sent: r.sent + 1 }).eq("id", r.id);
    } else failed++;
    await new Promise((done) => setTimeout(done, 600)); // Resend takes only a few requests a second
  }
  return json({ day, sent, skipped, failed });
}
