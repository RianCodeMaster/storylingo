"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { Exam } from "@/lib/exam";
import { useI18n } from "@/lib/i18n";
import { loadSettings, loadTicks, type PlanSettings, saveSettings, saveTicks, weekPlan } from "@/lib/plan";

const HOURS = [1, 2, 3, 4, 5, 6, 8, 10];
const DAYS = 5; // a week's minutes are shown per day as well, for five study days

/**
 * The study plan by exam date (lib/plan.ts): the learner gives the date and the hours a week; every week the plan
 * says how many minutes go to words, phrases and stories (links to those parts of the app) and which exam parts to
 * train (they open below), with ticks for what is done. A phase line says where they are: laying the foundation,
 * exam training, the last weeks. Everything stays on this device.
 */
export default function StudyPlan({ exam, onPart }: { exam: Exam; onPart: (key: string) => void }) {
  const { dict, edition, home, fill, lang } = useI18n();
  const T = exam.texts[edition.base];
  const [settings, setSettings] = useState<PlanSettings | null>(null);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<PlanSettings>({ date: "", hours: 5 });
  const [today, setToday] = useState<Date | null>(null);
  const [ticks, setTicks] = useState<string[]>([]);

  // The date and the saved plan belong to this device and this visit, not to the build.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- browser-only values, unknown during server render
    setToday(new Date());
    setSettings(loadSettings(exam.id));
  }, [exam.id]);

  const plan = settings && today ? weekPlan(exam, settings, today) : null;

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- ticks are per week, read from this device
    if (plan) setTicks(loadTicks(exam.id, plan.week));
  }, [exam.id, plan?.week]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!exam.plan || !today) return null;

  function save() {
    if (!draft.date) return;
    saveSettings(exam.id, draft);
    setSettings(draft);
    setEditing(false);
  }

  function tick(key: string) {
    if (!plan) return;
    const next = ticks.includes(key) ? ticks.filter((t) => t !== key) : [...ticks, key];
    setTicks(next);
    saveTicks(exam.id, plan.week, next);
  }

  if (!settings || editing) {
    return (
      <div className="card study-plan">
        <strong>{dict.plan.make}</strong>
        <p className="small muted">{dict.plan.makeHint}</p>
        <label className="exam-field">
          <span>{dict.plan.examDate}</span>
          <input type="date" value={draft.date} onChange={(e) => setDraft({ ...draft, date: e.target.value })} />
        </label>
        <div className="exam-field">
          <span>{dict.plan.hours}</span>
          <span className="topic-chips">
            {HOURS.map((h) => (
              <button
                key={h}
                type="button"
                className={draft.hours === h ? "chosen-level" : ""}
                onClick={() => setDraft({ ...draft, hours: h })}
              >
                {fill(dict.plan.hoursN, { n: h })}
              </button>
            ))}
          </span>
        </div>
        <p className="small muted">🔒 {dict.plan.private}</p>
        <button className="primary" disabled={!draft.date} onClick={save}>
          {dict.plan.create} <span className="arrow">→</span>
        </button>
      </div>
    );
  }

  if (!plan) return null;
  const date = new Date(`${settings.date}T12:00:00`).toLocaleDateString(lang, { day: "numeric", month: "long", year: "numeric" });
  const phase = dict.plan.phases[plan.phase as keyof typeof dict.plan.phases];
  const rows = [
    ...plan.basics.map((b) => ({
      key: b.key,
      label: dict.plan.basics[b.key],
      minutes: b.minutes,
      href: `${home}/${b.key}`,
      part: null as string | null,
    })),
    ...plan.parts.map((p) => ({
      key: p.key,
      label: T.parts[p.key]?.title ?? p.key,
      minutes: p.minutes,
      href: null as string | null,
      part: p.key,
    })),
  ].filter((r) => r.minutes > 0);
  const done = rows.filter((r) => ticks.includes(r.key)).length;

  return (
    <div className="card study-plan">
      <strong>📅 {dict.plan.title}</strong>
      {plan.weeksLeft === 0 ? (
        <p>{dict.plan.past}</p>
      ) : (
        <>
          <p className="study-weeks">
            {plan.weeksLeft === 1 ? fill(dict.plan.oneWeek, { date }) : fill(dict.plan.weeksLeft, { n: plan.weeksLeft, date })}
          </p>
          {phase && (
            <p className="small">
              <strong>{phase.name}.</strong> {phase.text}
            </p>
          )}
          <p className="small muted">
            {dict.plan.thisWeek} · {fill(dict.plan.done, { done, total: rows.length })}
          </p>
          {rows.map((r) => (
            <div key={r.key} className="study-row">
              <input type="checkbox" checked={ticks.includes(r.key)} onChange={() => tick(r.key)} aria-label={r.label} />
              {r.href ? (
                <Link href={r.href}>{r.label}</Link>
              ) : (
                <button type="button" className="study-link" onClick={() => onPart(r.part!)}>
                  🎓 {r.label}
                </button>
              )}
              <span className="small muted">
                {fill(dict.plan.minutes, { n: r.minutes })} · {fill(dict.plan.perDay, { n: Math.max(1, Math.round(r.minutes / DAYS)) })}
              </span>
            </div>
          ))}
        </>
      )}
      <button
        type="button"
        className="small"
        onClick={() => {
          setDraft(settings);
          setEditing(true);
        }}
      >
        ✏️ {dict.plan.change}
      </button>
    </div>
  );
}
