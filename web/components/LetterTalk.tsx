"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { type Exam, examHref, type LetterPart, type LetterTask, type LetterTexts } from "@/lib/exam";
import { useI18n } from "@/lib/i18n";
import LetterExam, { LetterSheet } from "./LetterExam";
import HowItWorks from "./HowItWorks";
import ModeChoice from "./ModeChoice";
import Steps from "./Steps";
import { LockMark, useExamAccess } from "./ExamAccess";

type Step = "start" | "write" | "model";

/**
 * Exam part "write a short e-mail" (DTZ Schreiben, docs/dtz.md), in two pages. The part's page (LetterList): the
 * intro, the building blocks per function and tips on the form (folded), and the tasks. A task's page (LetterItem):
 * the sheet with its four points, then writing it yourself in exam mode (LetterExam) or the model letter whose
 * sentences show which point they answer.
 */
export function LetterList({ exam, part }: { exam: Exam; part: LetterPart }) {
  const { dict, edition, home } = useI18n();
  const T = exam.texts[edition.base].parts[part.key] as LetterTexts;
  const access = useExamAccess(exam.id);
  return (
    <>
      <HowItWorks intro={T.intro}>
        <strong>{T.toolbox}</strong>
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
      </HowItWorks>
      <h2>{dict.exam.chooseTask}</h2>
      <nav className="tiles exam-tasks">
        {part.tasks.map((t, i) => (
          <Link key={t.key} href={examHref(home, exam.id, part.key, t.key)} className="tile">
            <span className="tile-icon">✉️</span>
            <strong>{T.tasks[t.key]?.title ?? t.key} <LockMark shown={access.locked(i)} /></strong>
            <span className="tile-sub">{T.register[t.register]}</span>
          </Link>
        ))}
      </nav>
    </>
  );
}

export function LetterItem({ exam, part, task }: { exam: Exam; part: LetterPart; task: LetterTask }) {
  const { dict, edition, home, fill } = useI18n();
  const router = useRouter();
  const T = exam.texts[edition.base].parts[part.key] as LetterTexts;
  const [step, setStep] = useState<Step>("start");
  const back = () => router.push(examHref(home, exam.id, part.key));

  if (step === "write") {
    return <LetterExam exam={exam} part={part} texts={T} task={task} onModel={() => setStep("model")} onBack={back} />;
  }

  // The model letter in steps (docs/ux.md): one point of the sheet per screen, with the sentences that answer it
  // (the greeting with the first point, the ending with the last); then writing it yourself.
  if (step === "model") {
    const TT = T.tasks[task.key];
    const firstAnswer = task.letter.findIndex((l) => l.point > 0);
    const lastAnswer = task.letter.length - 1 - [...task.letter].reverse().findIndex((l) => l.point > 0);
    const steps = task.points.map((point, i) => {
      const n = i + 1;
      const lines = task.letter.filter((l, j) =>
        l.point === n || (n === 1 && l.point === 0 && j < firstAnswer) || (n === task.points.length && l.point === 0 && j > lastAnswer));
      return (
        <div key={n} className="card">
          <span className="exam-point">{fill(dict.exam.pointN, { n })}</span>
          <p className="story-text" dir="ltr">{point}</p>
          <p className="small muted">{TT?.points[i]}</p>
          <div className="exam-letter-lines">
            {lines.map((l) => (
              <div key={l.key} className="exam-line">
                <p className="story-text" dir="ltr" lang={exam.target}>{l.text}</p>
                <p className="small muted">{TT?.letter[l.key]}</p>
              </div>
            ))}
          </div>
        </div>
      );
    });
    return <Steps steps={steps} doneLabel={`✍️ ${dict.exam.write}`} onDone={() => setStep("write")} />;
  }

  return (
    <>
      <LetterSheet texts={T} task={task} />
      <ModeChoice onExam={() => setStep("write")} onLearn={() => setStep("model")} />
    </>
  );
}
