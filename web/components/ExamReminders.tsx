"use client";

import { useEffect, useState } from "react";
import { currentAccount } from "@/lib/account";
import { useI18n } from "@/lib/i18n";
import { loadSettings, saveSettings } from "@/lib/plan";
import { ensureLearner, supabase } from "@/lib/supabase";
import ActionBar from "./ActionBar";
import { useCountExamStart } from "./RecordExamStart";

type State = "form" | "busy" | "sent" | "on" | "stopped" | "error";
const key = (exam: string) => `qissio.reminders.${exam}`;

function known(exam: string): { state: State; date: string } | null {
  try {
    return JSON.parse(localStorage.getItem(key(exam)) ?? "null");
  } catch {
    return null;
  }
}

/** Whether this device already signed up (then nobody asks again). */
export const hasReminders = (exam: string) => ["sent", "on"].includes(known(exam)?.state ?? "");

/** The exam's home after a click in a mail (?reminders=on or stopped): one line that says it worked. */
export function ReminderNews({ examId }: { examId: string }) {
  const { dict, fill, lang } = useI18n();
  const [text, setText] = useState<string | null>(null);
  useEffect(() => {
    const now = new URLSearchParams(window.location.search).get("reminders");
    if (now !== "on" && now !== "stopped") return;
    const date = known(examId)?.date ?? "";
    localStorage.setItem(key(examId), JSON.stringify({ state: now, date }));
    const when = date ? new Date(`${date}T12:00:00`).toLocaleDateString(lang, { day: "numeric", month: "long" }) : "";
    // eslint-disable-next-line react-hooks/set-state-in-effect -- from the address, unknown during server render
    setText(now === "stopped" ? dict.reminders.stopped : when ? fill(dict.reminders.on, { date: when }) : dict.reminders.page.confirmed);
  }, [examId, dict, fill, lang]);
  return text ? <p className="card">{text}</p> : null;
}

/**
 * Sign up for e-mail reminders until the exam (docs/herinneringen.md): the exam date, an address and a ticked box.
 * The server sends a confirmation mail first (double opt-in); after the click the exam's page opens with
 * ?reminders=on and says they are on (ReminderNews). It is asked once, after the first try on the ads page (there
 * `onDone` makes it a screen of its own, with "not now"), and it lives on the study plan's page (folded). The date
 * is asked only once as well: the plan's date is used when there is one, and the other way round. What this device
 * knows (sent, on, the date) stays in localStorage. Signing up counts in the funnel as the exam row "reminders".
 */
export function ExamReminders({ examId, onDone }: { examId: string; onDone?: () => void }) {
  const { dict, edition, fill, lang } = useI18n();
  const t = dict.reminders;
  const countSignup = useCountExamStart(examId, "reminders");
  const [state, setState] = useState<State>("form");
  const [shown, setShown] = useState(!!onDone);
  const [date, setDate] = useState("");
  const [askDate, setAskDate] = useState(true);
  const [email, setEmail] = useState("");
  const [consent, setConsent] = useState(false);
  const [tomorrow, setTomorrow] = useState<string>();

  useEffect(() => {
    // Browser-only: what this device knows, the plan's date, the account's address, and a mail link's outcome.
    const mine = known(examId);
    const next: State | null = mine?.state ?? null;
    const planned = mine?.date || loadSettings(examId)?.date || "";
    /* eslint-disable react-hooks/set-state-in-effect -- browser-only values, unknown during server render */
    setDate(planned);
    setAskDate(!planned);
    // Tomorrow at the earliest: an exam today needs no reminder.
    setTomorrow(new Date(Date.now() + 86_400_000).toLocaleDateString("sv-SE"));
    if (next) {
      setState(next);
      setShown(true);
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

  const ready = state !== "busy" && !!date && !!email && consent;

  if (!shown) {
    return (
      <button type="button" className="card nudge reminders-card"
        onClick={() => {
          const planned = loadSettings(examId)?.date ?? ""; // a plan made on this page just now
          setDate((d) => d || planned);
          setAskDate(!date && !planned);
          setShown(true);
        }}
      >
        <strong>{t.title}</strong> <span className="arrow">→</span>
      </button>
    );
  }

  if (state === "sent" || state === "on" || state === "stopped") {
    return (
      <section className="card reminders-card">
        <strong>{t.title}</strong>
        <p>{state === "sent" ? t.sent : state === "on" ? fill(t.on, { date: when }) : t.stopped}</p>
        {onDone ? (
          <ActionBar>
            <span />
            <button type="button" className="primary action-main" onClick={onDone}>{dict.wizard.next}</button>
          </ActionBar>
        ) : (
          <button type="button" className="link small" onClick={() => { setAskDate(true); setState("form"); }}>
            {t.change}
          </button>
        )}
      </section>
    );
  }

  return (
    <form className="card reminders-card" onSubmit={submit}>
      <strong>{t.title}</strong>
      <p className="small muted">{t.hint}</p>
      {askDate && (
        <label className="exam-field">
          <span>{t.date}</span>
          <input type="date" required min={tomorrow} value={date} onChange={(e) => setDate(e.target.value)} />
        </label>
      )}
      <label className="exam-field">
        <span>{t.email}</span>
        <input type="email" required autoComplete="email" dir="ltr" value={email} onChange={(e) => setEmail(e.target.value)} />
      </label>
      <label className="check">
        <input type="checkbox" required checked={consent} onChange={(e) => setConsent(e.target.checked)} />
        {t.consent}
      </label>
      {state === "error" && <p className="small">{t.error}</p>}
      {onDone ? (
        <ActionBar>
          <button type="button" className="wizard-back" onClick={onDone}>{dict.exam.notNow}</button>
          <button className="primary action-main" disabled={!ready}>{t.submit}</button>
        </ActionBar>
      ) : (
        <button className="primary" disabled={!ready}>{t.submit}</button>
      )}
    </form>
  );
}
