import { connection } from "next/server";
import { admin, json } from "@/lib/payments";
import { dayMail, send, today } from "@/lib/reminders";

// Resend's free plan sends 100 mails a day, login codes included: leave room for those. Raise it with a paid plan.
const MAX_A_DAY = 60;
export const maxDuration = 120;

/**
 * The daily run (docs/herinneringen.md): Vercel's cron calls this every morning (vercel.json).
 * Every confirmed, not stopped sign-up whose exam is still ahead and that had no mail today gets today's reminder,
 * if today is one of its days (lib/reminders.ts dueToday).
 *
 * Safe without a secret: a stranger's call can only do what the cron does anyway. It works in the morning hours only,
 * each row is claimed before its mail goes out (so never two a day, also when two calls run at once), the day's
 * maximum counts all calls together, and the answer tells nothing. With CRON_SECRET set, that is checked as well.
 */
export async function GET(request: Request) {
  await connection(); // never prerendered: a stored answer would mean no mails
  const secret = process.env.CRON_SECRET;
  if (secret && request.headers.get("authorization") !== `Bearer ${secret}`) return json({ error: "auth" }, 401);
  // The cron runs at 6:00 UTC; on Vercel's free plan that is somewhere within the hour.
  const hour = new Date().getUTCHours();
  if (process.env.NODE_ENV === "production" && hour !== 6 && hour !== 7) return json({ ok: true });
  const day = today();
  const db = admin();
  const { data: rows, error } = await db
    .from("exam_reminders")
    .select("id, token, user_id, edition, exam, exam_date, email, sent, last_sent_on")
    .not("confirmed_at", "is", null)
    .is("stopped_at", null)
    .gt("exam_date", day)
    .or(`last_sent_on.is.null,last_sent_on.lt.${day}`)
    .order("exam_date") // the nearest exam first: when the day's mails run out, the others wait
    .limit(500);
  const { count, error: countError } = await db
    .from("exam_reminders")
    .select("id", { count: "exact", head: true })
    .eq("last_sent_on", day);
  if (error || countError) {
    console.error("reminders: no run", error?.message ?? countError?.message);
    return json({ error: "server" }, 500);
  }
  const room = MAX_A_DAY - (count ?? 0);

  let sent = 0;
  let skipped = 0;
  let failed = 0;
  for (const r of rows ?? []) {
    if (sent + failed >= room) break;
    const { data: bought } = await db.from("purchases").select("product").eq("user_id", r.user_id).eq("status", "active");
    const mail = dayMail(r, day, new Set((bought ?? []).map((b) => b.product as string)));
    if (!mail) {
      skipped++;
      continue;
    }
    // Claim the row first: only the call that gets it back sends. Stopped in the meantime: no mail either.
    const { data: claimed } = await db
      .from("exam_reminders")
      .update({ last_sent_on: day, sent: r.sent + 1 })
      .eq("id", r.id)
      .is("stopped_at", null)
      .or(`last_sent_on.is.null,last_sent_on.lt.${day}`)
      .select("id");
    if (!claimed?.length) continue;
    if (await send(mail)) sent++;
    else {
      failed++;
      await db.from("exam_reminders").update({ last_sent_on: r.last_sent_on, sent: r.sent }).eq("id", r.id);
    }
    await new Promise((done) => setTimeout(done, 600)); // Resend takes only a few requests a second
  }
  console.log(`reminders ${day}: sent ${sent}, not today ${skipped}, failed ${failed}`);
  return json({ ok: true });
}
