"use client";

import { useEffect, useMemo, useState } from "react";
import {
  type Answers, asked, compose, composeFollowUps, type Exam, type Field, loadAnswers, missing, saveAnswers, type SelfIntroPart,
  type SelfIntroTexts,
} from "@/lib/exam";
import { useI18n } from "@/lib/i18n";
import { speak, stopSpeaking } from "@/lib/speech";
import SelfIntroExam from "./SelfIntroExam";
import Shadowing from "./Shadowing";

type Step = "form" | "text" | "practise" | "exam" | "done";

/**
 * Exam part "introduce yourself" (DTZ Sprechen Teil 1, docs/dtz.md): the learner fills in their own facts once, the
 * app turns them into a personal text at the exam's level (lib/exam.ts compose), and they practise it sentence by
 * sentence with the shadowing screen until it comes out fluently. Then exam mode (SelfIntroExam): without the
 * text, and with the examiner's follow-up questions (Teil 1b). The answers stay on this device.
 */
export default function SelfIntro({ exam, part }: { exam: Exam; part: SelfIntroPart }) {
  const { dict, edition, fill } = useI18n();
  const T = exam.texts[edition.base].parts[part.key] as SelfIntroTexts;
  const [answers, setAnswers] = useState<Answers>({});
  const [step, setStep] = useState<Step>("form");
  const [tried, setTried] = useState(false); // asked to go on with fields still empty: show which

  // Saved answers come from this device only, so they are read after the first render.
  useEffect(() => {
    const saved = loadAnswers(exam.id, part.key);
    if (!saved) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- browser-only storage, unknown during server render
    setAnswers(saved);
    if (missing(part, saved).length === 0) setStep("text");
  }, [exam.id, part]);

  useEffect(() => stopSpeaking, []);

  const lines = useMemo(() => compose(exam, part, edition.base, answers), [exam, part, edition.base, answers]);
  const followups = useMemo(
    () => composeFollowUps(exam, part, edition.base, answers),
    [exam, part, edition.base, answers],
  );
  const empty = missing(part, answers);

  function set(key: string, value: string | string[]) {
    setAnswers((a) => ({ ...a, [key]: value }));
  }

  function toText() {
    setTried(true);
    if (empty.length) return;
    saveAnswers(exam.id, part.key, answers);
    setStep("text");
  }

  /** The whole text once, sentence after sentence, in the voice the learner practises with. */
  function hearAll(i = 0) {
    if (i >= lines.length) return;
    speak(lines[i].text, exam.target, "story", () => hearAll(i + 1));
  }

  if (step === "practise") {
    return (
      <Shadowing
        lines={lines.map((l) => ({ text: l.text, start: 0, end: 0, audioUrl: null }))}
        lang={exam.target}
        onDone={() => setStep("done")}
      />
    );
  }

  if (step === "exam") {
    return <SelfIntroExam exam={exam} part={part} lines={lines} followups={followups} onBack={() => setStep("text")} />;
  }

  return (
    <>
      <h2>{T.title}</h2>
      <p className="muted">{T.intro}</p>
      {/* The sheet the examiner puts on the table: the learner sees the same keywords in the exam. */}
      <div className="card">
        <p className="small muted">{T.keywords}</p>
        <p className="exam-keywords" dir="ltr">
          {part.keywords.join(" · ")}
        </p>
      </div>

      {step === "form" && (
        <div className="card exam-form">
          {part.fields.filter((f) => asked(f, answers)).map((f) => (
            <FieldInput
              key={f.key}
              field={f}
              label={T.fields[f.key]?.label ?? f.key}
              help={T.fields[f.key]?.help}
              names={T.options[f.key] ?? {}}
              value={answers[f.key]}
              invalid={tried && empty.includes(f.key)}
              onChange={(v) => set(f.key, v)}
            />
          ))}
          {tried && empty.length > 0 && <p className="small error">{dict.exam.required}</p>}
          <p className="small muted">🔒 {dict.exam.private}</p>
          <button className="primary" onClick={toText}>
            {dict.exam.makeText} <span className="arrow">→</span>
          </button>
        </div>
      )}

      {(step === "text" || step === "done") && (
        <>
          {step === "done" && <p className="card nudge">🎉 {dict.exam.done}</p>}
          <div className="card">
            <strong>{dict.exam.yourText}</strong>
            {lines.map((l) => (
              <div key={l.key} className="exam-line">
                <p className="story-text" dir="ltr">{l.text}</p>
                <p className="small muted">{l.meaning}</p>
              </div>
            ))}
            <p className="small muted">{fill(dict.exam.minute, { n: lines.length })}</p>
          </div>
          <button className="primary" onClick={() => setStep("practise")}>
            🎤 {dict.exam.practise} <span className="arrow">→</span>
          </button>
          {/* Once the text comes out fluently: without it, and with the examiner's questions. */}
          {part.followups.length > 0 && part.timing && (
            <button onClick={() => setStep("exam")}>🎓 {dict.exam.examMode}</button>
          )}
          <div className="row">
            <button onClick={() => hearAll()}>🔊 {dict.exam.hearAll}</button>
            <button onClick={() => setStep("form")}>✏️ {dict.exam.edit}</button>
          </div>
        </>
      )}
    </>
  );
}

/** This year, read in the browser (during prerender the date is unknown, and must not be baked into the page). */
function useThisYear() {
  const [year, setYear] = useState<number | null>(null);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- the current date belongs to the visit, not the build
  useEffect(() => setYear(new Date().getFullYear()), []);
  return year;
}

/** One question of the form: typed text, a year, one option (chips) or several. */
function FieldInput({
  field, label, help, names, value, invalid, onChange,
}: {
  field: Field;
  label: string;
  help?: string;
  names: Record<string, string>;
  value: string | string[] | undefined;
  invalid: boolean;
  onChange: (value: string | string[]) => void;
}) {
  const { dict } = useI18n();
  const year = useThisYear();
  return (
    <label className={`exam-field ${invalid ? "invalid" : ""}`}>
      <span>{label}</span>
      {help && <span className="small muted">{help}</span>}
      {field.kind === "text" && (
        <input dir="ltr" value={(value as string) ?? ""} onChange={(e) => onChange(e.target.value)} />
      )}
      {field.kind === "year" && (
        <select value={(value as string) ?? ""} onChange={(e) => onChange(e.target.value)}>
          <option value="">{dict.exam.choose}</option>
          {Array.from({ length: year ? 40 : 0 }, (_, i) => String(year! - i)).map((y) => (
            <option key={y} value={y}>{y}</option>
          ))}
        </select>
      )}
      {field.kind === "choice" && (
        <span className="topic-chips">
          {field.options.map((o) => (
            <button
              key={o.key}
              type="button"
              className={value === o.key ? "chosen-level" : ""}
              onClick={() => onChange(value === o.key && field.optional ? "" : o.key)}
            >
              {names[o.key] ?? o.key}
            </button>
          ))}
        </span>
      )}
      {field.kind === "multi" && (
        <span className="topic-chips">
          {field.options.map((o) => {
            const chosen = Array.isArray(value) && value.includes(o.key);
            const list = Array.isArray(value) ? value : [];
            return (
              <button
                key={o.key}
                type="button"
                className={chosen ? "chosen-level" : ""}
                onClick={() => onChange(chosen ? list.filter((k) => k !== o.key) : [...list, o.key])}
              >
                {names[o.key] ?? o.key}
              </button>
            );
          })}
        </span>
      )}
    </label>
  );
}
