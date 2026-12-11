"use client";

import { useEffect, useState } from "react";
import { currentAccount } from "@/lib/account";
import { useI18n } from "@/lib/i18n";
import { loadSettings, saveSettings } from "@/lib/plan";
import { ensureLearner, supabase } from "@/lib/supabase";
import { useCountExamStart } from "./RecordExamStart";

type State = "form" | "busy" | "sent" | "on" | "stopped" | "error";
const key = (exam: string) => `qissio.reminders.${exam}`;

/**
 * Sign up for e-mail reminders until the exam (docs/herinneringen.md): the exam date, an address and a ticked box.
 * The server sends a confirmation mail first (double opt-in); after the click the exam's page opens with
 * ?reminders=on and this card says they are on. Shown after the first try on the ads page (open) and on the
 * exam's home (folded, one tap to open). What this device knows (sent, on, the date) stays in localStorage; the
 * date also fills the study plan when there is none yet, so plan and mails agree. Signing up counts in the funnel
 * as the exam row "reminders".
 */
export function ExamReminders({ examId, open = false }: { examId: string; open?: boolean }) {
  const { dict, edition, fill, lang } = useI18n();
  const t = dict.reminders;
  const countSignup = useCountExamStart(examId, "reminders");
  const [state, setState] = useState<State>("form");
  const [shown, setShown] = useState(open);
  const [date, setDate] = useState("");
  const [email, setEmail] = useState("");
  const [consent, setConsent] = useState(false);
  const [tomorrow, setTomorrow] = useState<string>();

  useEffect(() => {
    // Browser-only: what this device knows, the plan's date, the account's address, and a mail link's outcome.
    const known = (() => {
      try {
        return JSON.parse(localStorage.getItem(key(examId)) ?? "null") as { state: State; date: string } | null;
      } catch {
        return null;
      }
    })();
    const fromLink = new URLSearchParams(window.location.search).get("reminders");
    const next: State | null = fromLink === "on" || fromLink === "stopped" ? fromLink : known?.state ?? null;
    /* eslint-disable react-hooks/set-state-in-effect -- browser-only values, unknown during server render */
    setDate(known?.date ?? loadSettings(examId)?.date ?? "");
    // Tomorrow at the earliest: an exam today needs no reminder.
    setTomorrow(new Date(Date.now() + 86_400_000).toLocaleDateString("sv-SE"));
    if (next) {
      setState(next);
      setShown(true);
      if (fromLink) localStorage.setItem(key(examId), JSON.stringify({ state: next, date: known?.date ?? "" }));
    }
    /* eslint-enable react-hooks/set-state-in-effect */
    void currentAccount().then((a) => a && !a.anonymous && a.email && setEmail((e) => e || a.email!));
  }, [examId]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setState("busy");
    try {
      await ensureLearner(edition.base);
      const { data } = await supabase().auth.getSession();
      const response = await fetch("/api/reminders", {
        method: "POST",
        headers: { "content-type": "application/json", authorization: `Bearer ${data.session?.access_token ?? ""}` },
        body: JSON.stringify({ edition: edition.slug, exam: examId, date, email, consent }),
      });
      const result = (await response.json().catch(() => ({}))) as { status?: "sent" | "on" };
      if (!response.ok || !result.status) throw new Error("reminders");
      localStorage.setItem(key(examId), JSON.stringify({ state: result.status, date }));
      if (!loadSettings(examId)) saveSettings(examId, { date, hours: 3 });
      countSignup();
      setState(result.status);
    } catch {
      setState("error");
    }
  }

  const when = date ? new Date(`${date}T12:00:00`).toLocaleDateString(lang, { day: "numeric", month: "long", year: "numeric" }) : "";

  if (!shown) {
    return (
      <button type="button" className="card nudge reminders-card" onClick={() => setShown(true)}>
        <strong>{t.title}</strong> <span className="arrow">→</span>
      </button>
    );
  }

  if (state === "sent" || state === "on" || state === "stopped") {
    return (
      <section className="card reminders-card">
        <strong>{t.title}</strong>
        <p>{state === "sent" ? t.sent : state === "on" ? fill(t.on, { date: when }) : t.stopped}</p>
        <button type="button" className="link small" onClick={() => setState("form")}>
          {t.change}
        </button>
      </section>
    );
  }

  return (
    <form className="card reminders-card" onSubmit={submit}>
      <strong>{t.title}</strong>
      <p className="small muted">{t.hint}</p>
      <label className="exam-field">
        <span>{t.date}</span>
        <input type="date" required min={tomorrow} value={date} onChange={(e) => setDate(e.target.value)} />
      </label>
      <label className="exam-field">
        <span>{t.email}</span>
        <input type="email" required autoComplete="email" dir="ltr" value={email} onChange={(e) => setEmail(e.target.value)} />
      </label>
      <label className="check">
        <input type="checkbox" required checked={consent} onChange={(e) => setConsent(e.target.checked)} />
        {t.consent}
      </label>
      {state === "error" && <p className="small">{t.error}</p>}
      <button className="primary" disabled={state === "busy" || !date || !email || !consent}>
        {t.submit} <span className="arrow">→</span>
      </button>
    </form>
  );
}
