import { EDITIONS } from "@/lib/editions";
import { EXAMS } from "@/lib/exam";
import { admin, json, learnerOf } from "@/lib/payments";
import { confirmMail, send, today } from "@/lib/reminders";

/**
 * Whether a confirmation mail must wait. Anyone can type any address here, so without a limit this form could fill
 * a stranger's mailbox or use up the day's mails, which the login codes need too (Resend free: 100 a day). One mail
 * per learner a minute, one per address in ten minutes, and 30 unconfirmed sign-ups a day in all. When counting
 * fails, no mail goes out.
 */
async function tooMany(email: string, lastTry?: string): Promise<boolean> {
  const ago = (minutes: number) => new Date(Date.now() - minutes * 60_000).toISOString();
  if (lastTry && Date.parse(lastTry) > Date.parse(ago(1))) return true;
  const waiting = () =>
    admin().from("exam_reminders").select("id", { count: "exact", head: true }).is("confirmed_at", null);
  const [address, all] = await Promise.all([
    waiting().eq("email", email).gt("consent_at", ago(10)),
    waiting().gt("consent_at", ago(24 * 60)),
  ]);
  if (address.error || all.error) return true;
  return (address.count ?? 0) >= 1 || (all.count ?? 0) >= 30;
}

/**
 * Sign up for exam reminders (docs/herinneringen.md): the app posts { edition, exam, date, email, consent } with the
 * learner's session token (an anonymous learner too). A new sign-up, or a new address, gets the confirmation mail
 * first; nothing else goes out until that link is clicked. Someone already confirmed at this address who only
 * changes the date keeps their reminders without a new mail.
 */
export async function POST(request: Request) {
  const user = await learnerOf(request);
  if (!user) return json({ error: "login" }, 401);
  const body = (await request.json().catch(() => ({}))) as {
    edition?: string;
    exam?: string;
    date?: string;
    email?: string;
    consent?: boolean;
  };
  const edition = body.edition ? EDITIONS[body.edition] : undefined;
  const exam = body.exam ? EXAMS[body.exam] : undefined;
  const email = body.email?.trim().toLowerCase() ?? "";
  const date = body.date ?? "";
  if (!edition || !exam || exam.target !== edition.target || !exam.texts[edition.base]) return json({ error: "exam" }, 400);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) return json({ error: "email" }, 400);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || date <= today() || date > `${Number(today().slice(0, 4)) + 2}-12-31`) {
    return json({ error: "date" }, 400);
  }
  // The box must be ticked: the consent is the sign-up.
  if (body.consent !== true) return json({ error: "consent" }, 400);

  const db = admin();
  const { data: before } = await db
    .from("exam_reminders")
    .select("email, confirmed_at, stopped_at, consent_at")
    .eq("user_id", user.id)
    .eq("edition", edition.slug)
    .eq("exam", exam.id)
    .maybeSingle();
  const stillOn = !!before && before.email === email && !!before.confirmed_at && !before.stopped_at;
  if (!stillOn && (await tooMany(email, before?.consent_at))) return json({ error: "later" }, 429);
  const now = new Date().toISOString();
  const row = {
    user_id: user.id,
    edition: edition.slug,
    exam: exam.id,
    exam_date: date,
    email,
    consent_at: now,
    ...(stillOn ? {} : { token: crypto.randomUUID(), confirmed_at: null, stopped_at: null }),
  };
  const { data: saved, error } = await db
    .from("exam_reminders")
    .upsert(row, { onConflict: "user_id,edition,exam" })
    .select("token, user_id, edition, exam, exam_date, email")
    .single();
  if (error || !saved) {
    console.warn("reminder not saved", error?.message);
    return json({ error: "server" }, 500);
  }
  if (stillOn) return json({ status: "on" });
  const mail = confirmMail(saved);
  if (!mail || !(await send(mail))) return json({ error: "mail" }, 502);
  return json({ status: "sent" });
}
