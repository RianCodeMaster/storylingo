"use client";

import { useState } from "react";
import { type Exam, type LetterPart, type LetterTask, type LetterTexts } from "@/lib/exam";
import { useI18n } from "@/lib/i18n";
import LetterExam, { LetterSheet, ModelLetter } from "./LetterExam";

type Step = "start" | "write" | "model";

/**
 * Exam part "write a short e-mail" (DTZ Schreiben, docs/dtz.md). First the building blocks per function (greeting,
 * why you write, asking, ending) and a few tips on the form. Per task the sheet with its four points, then writing
 * it yourself in exam mode (LetterExam), or the model letter whose sentences show which point they answer.
 */
export default function LetterTalk({ exam, part }: { exam: Exam; part: LetterPart }) {
  const { dict, edition } = useI18n();
  const T = exam.texts[edition.base].parts[part.key] as LetterTexts;
  const [task, setTask] = useState<LetterTask | null>(null);
  const [step, setStep] = useState<Step>("start");

  function open(t: LetterTask | null) {
    setTask(t);
    setStep("start");
  }

  if (task && step === "write") {
    return <LetterExam exam={exam} part={part} texts={T} task={task} onModel={() => setStep("model")} onBack={() => open(null)} />;
  }

  return (
    <>
      <h2>{T.title}</h2>
      <p className="muted">{T.intro}</p>
      <details className="card">
        <summary>
          <strong>{T.toolbox}</strong>
        </summary>
        {part.functions.map((f) => (
          <div key={f} className="exam-step">
            <p className="small">{T.functions[f]}</p>
            {part.phrases.filter((p) => p.step === f).map((p) => (
              <div key={p.key} className="exam-line">
                <p className="story-text" dir="ltr">{p.text}</p>
                <p className="small muted">{T.phrases[p.key]}</p>
              </div>
            ))}
          </div>
        ))}
        <div className="exam-step">
          <p className="small">{dict.exam.tipsTitle}</p>
          <ul className="exam-tips">
            {T.tips.map((tip) => (
              <li key={tip} className="small">{tip}</li>
            ))}
          </ul>
        </div>
      </details>

      {!task && (
        <>
          <strong>{dict.exam.chooseTask}</strong>
          <nav className="tiles">
            {part.tasks.map((t) => (
              <button key={t.key} className="tile" onClick={() => open(t)}>
                <span className="tile-icon">✉️</span>
                <strong>{T.tasks[t.key]?.title ?? t.key}</strong>
                <span className="tile-sub">{T.register[t.register]}</span>
              </button>
            ))}
          </nav>
        </>
      )}

      {task && (
        <>
          <LetterSheet texts={T} task={task} />
          {step === "start" && (
            <>
              <button className="primary" onClick={() => setStep("write")}>
                ✍️ {dict.exam.write} <span className="arrow">→</span>
              </button>
              <button onClick={() => setStep("model")}>{dict.exam.showLetter}</button>
            </>
          )}
          {step === "model" && (
            <>
              <ModelLetter exam={exam} texts={T} task={task} />
              <button className="primary" onClick={() => setStep("write")}>
                ✍️ {dict.exam.write} <span className="arrow">→</span>
              </button>
            </>
          )}
          <button onClick={() => open(null)}>← {dict.exam.otherTask}</button>
        </>
      )}
    </>
  );
}
