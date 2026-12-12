import type { Dictionary } from "./i18n";
import { EDITIONS, type Edition } from "./editions";
import { EXAMS, type Exam, examHref, partName } from "./exam";
import { weekPlan } from "./plan";
import { examOffer, formatPrice, examOpen } from "./products";
import { fill, siteUrl } from "./site";
import ar from "@/dictionaries/ar.json";
import en from "@/dictionaries/en.json";
import nl from "@/dictionaries/nl.json";

/**
 * Exam reminders by e-mail (docs/herinneringen.md), the server's side: which day gets a mail, what it says, and
 * sending it through Resend. Server only: it needs RESEND_API_KEY. Without that key (locally) a mail is not sent
 * but written to the log, so the whole flow can be tried without a mail account.
 */

const DICTS: Record<string, Dictionary> = { nl, en, ar: ar as Dictionary };
export const dictOf = (edition: Edition) => DICTS[edition.base] ?? DICTS.en;

const DAY = 86_400_000;

/** Today as YYYY-MM-DD in Germany's time, where the exams are: the cron runs in the morning there. */
export const today = (now = new Date()) => now.toLocaleDateString("sv-SE", { timeZone: "Europe/Berlin" });

/** Whole days from `from` to `to` (both YYYY-MM-DD). */
export const daysBetween = (from: string, to: string) => Math.round((Date.parse(to) - Date.parse(from)) / DAY);

/**
 * Whether a reminder goes out today, `daysLeft` days before the exam. Every day in the last three weeks (that is
 * when it counts, and when people want the push); before that on Monday and Thursday only, so a date far ahead does
 * not turn into a mail every morning for months. The day before the exam gets the last one; the exam day nothing.
 */
export function dueToday(daysLeft: number, day: string): boolean {
  if (daysLeft < 1) return false;
  if (daysLeft <= 21) return true;
  const weekday = new Date(`${day}T12:00:00Z`).getUTCDay();
  return weekday === 1 || weekday === 4;
}

/**
 * The part to practise today: from the study plan's parts for this week (lib/plan.ts, at 3 hours a week), in turn
 * by day so a week touches each of them; an exam without a plan goes round all its parts.
 */
export function partFor(exam: Exam, examDate: string, day: string): string {
  const plan = weekPlan(exam, { date: examDate, hours: 3 }, new Date(`${day}T12:00:00`));
  const keys = plan?.parts.length ? plan.parts.map((p) => p.key) : exam.parts.map((p) => p.key);
  const n = Math.floor(Date.parse(day) / DAY);
  return keys[n % keys.length];
}

export interface Mail {
  to: string;
  subject: string;
  html: string;
  text: string;
  stop?: string; // the one-click unsubscribe address (List-Unsubscribe)
  lang: string;
}

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

/** One plain mail: a few lines, one button, and a small footer. No images, no tracking pixel. */
function layout(o: { lang: string; color: string; brand: string; lines: string[]; button: { label: string; href: string }; footer: string[] }) {
  const dir = o.lang === "ar" ? "rtl" : "ltr";
  const html = `<!doctype html><html lang="${o.lang}" dir="${dir}"><body style="margin:0;padding:24px;background:#f6f6f4;font-family:system-ui,-apple-system,Segoe UI,Arial,sans-serif;color:#222">
<div style="max-width:520px;margin:0 auto;background:#fff;border-radius:12px;padding:24px;direction:${dir};text-align:${dir === "rtl" ? "right" : "left"}">
<p style="margin:0 0 16px;font-weight:700;color:${o.color}">${esc(o.brand)}</p>
${o.lines.map((l) => `<p style="margin:0 0 14px;font-size:16px;line-height:1.5">${esc(l)}</p>`).join("\n")}
<p style="margin:20px 0"><a href="${esc(o.button.href)}" style="display:inline-block;background:${o.color};color:#fff;text-decoration:none;padding:12px 20px;border-radius:8px;font-weight:600">${esc(o.button.label)}</a></p>
${o.footer.map((f) => `<p style="margin:0 0 6px;font-size:12px;color:#888">${f}</p>`).join("\n")}
</div></body></html>`;
  const text = [o.brand, "", ...o.lines, "", `${o.button.label}: ${o.button.href}`, "", ...o.footer.map((f) => f.replace(/<[^>]+>/g, ""))].join("\n");
  return { html, text };
}

export interface Reminder {
  token: string;
  user_id: string;
  edition: string;
  exam: string;
  exam_date: string;
  email: string;
}

const dateIn = (lang: string, date: string) =>
  new Date(`${date}T12:00:00`).toLocaleDateString(lang, { day: "numeric", month: "long", year: "numeric" });

/** The first mail: the confirmation link (double opt-in). */
export function confirmMail(r: Reminder): Mail | null {
  const edition = EDITIONS[r.edition];
  const exam = EXAMS[r.exam];
  const texts = exam?.texts[edition?.base];
  if (!edition || !texts) return null;
  const t = dictOf(edition).reminders;
  const v = { exam: texts.name, date: dateIn(edition.base, r.exam_date) };
  const { html, text } = layout({
    lang: edition.base,
    color: edition.color,
    brand: edition.name,
    lines: [fill(t.mail.confirmBody, v)],
    button: { label: t.mail.confirmButton, href: `${siteUrl()}/api/reminders/confirm?t=${r.token}` },
    footer: [],
  });
  return { to: r.email, subject: fill(t.mail.confirmSubject, v), html, text, lang: edition.base };
}

/** Today's reminder, or null when today is not a reminder day for this sign-up. `owned`: the learner's products. */
export function dayMail(r: Reminder, day: string, owned: Set<string>): Mail | null {
  const edition = EDITIONS[r.edition];
  const exam = EXAMS[r.exam];
  const texts = exam?.texts[edition?.base];
  if (!edition || !texts) return null;
  const daysLeft = daysBetween(day, r.exam_date);
  if (!dueToday(daysLeft, day)) return null;
  const t = dictOf(edition).reminders;
  const key = partFor(exam, r.exam_date, day);
  const v = { n: daysLeft, exam: texts.name, part: partName(texts, key), date: dateIn(edition.base, r.exam_date) };
  const last = daysLeft === 1;
  const lines = [fill(last ? t.mail.lastBody : t.mail.dayBody, v)];
  const offer = examOffer(edition, exam.id);
  if (offer && !last && !examOpen(edition, exam.id, owned) && offer.texts[edition.base] && offer.prices[0]) {
    lines.push(fill(t.mail.offer, { title: offer.texts[edition.base].title, price: formatPrice(offer.prices[0], edition.base) }));
  }
  const stop = `${siteUrl()}/api/reminders/stop?t=${r.token}`;
  const href = `${siteUrl()}${examHref(`/${edition.slug}`, exam.id, key)}?utm_source=email&utm_campaign=reminder`;
  const { html, text } = layout({
    lang: edition.base,
    color: edition.color,
    brand: edition.name,
    lines,
    button: { label: t.mail.button, href },
    footer: [esc(fill(t.mail.why, v)), `<a href="${esc(stop)}" style="color:#888">${esc(t.mail.stop)}</a>`],
  });
  return { to: r.email, subject: fill(last ? t.mail.lastSubject : t.mail.daySubject, v), html, text, stop, lang: edition.base };
}

/** Send one mail through Resend; without RESEND_API_KEY only log it. Returns whether it went (or was logged). */
export async function send(mail: Mail): Promise<boolean> {
  const key = process.env.RESEND_API_KEY;
  if (!key) {
    // Online a missing key is a failure: never tell someone "we sent you an e-mail" when nothing went out.
    if (process.env.NODE_ENV === "production") {
      console.error("RESEND_API_KEY is not set: no mail sent");
      return false;
    }
    console.log(`[mail not sent, no RESEND_API_KEY] to=${mail.to} subject=${mail.subject}\n${mail.text}`);
    return true;
  }
  const headers: Record<string, string> = {};
  if (mail.stop) {
    headers["List-Unsubscribe"] = `<${mail.stop}>`;
    headers["List-Unsubscribe-Post"] = "List-Unsubscribe=One-Click";
  }
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { authorization: `Bearer ${key}`, "content-type": "application/json" },
    body: JSON.stringify({
      from: process.env.MAIL_FROM || "Qissio <oefenen@qissio.com>",
      to: [mail.to],
      subject: mail.subject,
      html: mail.html,
      text: mail.text,
      headers,
    }),
  });
  if (!response.ok) console.warn("mail failed", response.status, await response.text().catch(() => ""));
  return response.ok;
}

/** Where a link from a mail lands: the exam's page with what happened, or the home page for an unknown link. */
export function landing(request: Request, row: { edition: string; exam: string } | null, what: "on" | "stopped" | "unknown") {
  const origin = new URL(request.url).origin;
  const path = row ? `/${row.edition}/exam/${row.exam}` : "/";
  return Response.redirect(`${origin}${path}?reminders=${what}`, 303);
}
