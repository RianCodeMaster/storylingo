"use client";

import { useEffect, useState } from "react";
import { type Exam, examHref, type PlanPart, type PlanTask, type PlanTexts } from "@/lib/exam";
import { useI18n } from "@/lib/i18n";
import { doneId, useDone } from "@/lib/progress";
import { stopSpeaking } from "@/lib/speech";
import HowItWorks from "./HowItWorks";
import ActionBar from "./ActionBar";
import { StartBar, useNext } from "./ItemBars";
import PlanExam, { Sheet } from "./PlanExam";
import Shadowing from "./Shadowing";
import Steps from "./Steps";
import { Spoken } from "./takes";
import { useExamAccess } from "./ExamAccess";
import ExamRow from "./ExamRow";

type Step = "start" | "exam" | "model" | "practise" | "done";

/**
 * Exam part "plan something together" (DTZ Sprechen Teil 3, docs/dtz.md), in two pages. The part's page (PlanList):
 * the intro, the toolbox of phrases per function (folded) and the tasks to choose from. A task's page (PlanItem): the
 * sheet that lies on the table in the exam, then exam mode with the app as partner (PlanExam) or learning with the
 * model conversation and practising one's own lines.
 */
export function PlanList({ exam, part }: { exam: Exam; part: PlanPart }) {
  const { edition, home } = useI18n();
  const T = exam.texts[edition.base].parts[part.key] as PlanTexts;
  const { done } = useDone(exam.id);
  const access = useExamAccess(exam.id);
  return (
    <>
      <nav className="exam-rows">
        {part.tasks.map((t, i) => (
          <ExamRow
            key={t.key} href={examHref(home, exam.id, part.key, t.key)} icon="🗓️" title={T.tasks[t.key]?.title ?? t.key}
            done={done.has(doneId(part.key, t.key))} locked={access.locked(i)}
          />
        ))}
      </nav>
      <HowItWorks intro={T.intro}>
        <Toolbox part={part} texts={T} />
      </HowItWorks>
    </>
  );
}

/** The phrases per function: the same for every task, so worth learning first. */
function Toolbox({ part, texts }: { part: PlanPart; texts: PlanTexts }) {
  return (
    <>
      <strong>{texts.toolbox}</strong>
      {part.functions.map((f) => (
        <div key={f} className="exam-step">
          <p className="small">{texts.functions[f]}</p>
          {part.phrases.filter((p) => p.step === f).map((p) => (
            <div key={p.key} className="exam-line">
              <p className="story-text" dir="ltr">{p.text}</p>
              <p className="small muted">{texts.phrases[p.key]}</p>
            </div>
          ))}
        </div>
      ))}
    </>
  );
}

export function PlanItem({ exam, part, task }: { exam: Exam; part: PlanPart; task: PlanTask }) {
  const { dict, edition } = useI18n();
  const T = exam.texts[edition.base].parts[part.key] as PlanTexts;
  const [step, setStep] = useState<Step>("start");
  const { done, mark } = useDone(exam.id);
  const next = useNext(exam, part, task.key);

  useEffect(() => stopSpeaking, []);

  if (step === "practise") {
    return (
      <Shadowing
        lines={task.turns.map((t) => ({ text: t.answer, start: 0, end: 0, audioUrl: null }))}
        lang={exam.target}
        onDone={() => {
          mark(part.key, task.key);
          setStep("done");
        }}
      />
    );
  }
  if (step === "exam") {
    return <PlanExam exam={exam} part={part} texts={T} task={task} onResult={() => mark(part.key, task.key)} onNext={next} />;
  }

  // Learning with the model in steps (docs/ux.md): the sheet, then one turn per screen (what the partner says, what
  // you answer), then practising your own lines.
  if (step === "model") {
    const TT = T.tasks[task.key];
    const steps = [
      <Sheet key="sheet" exam={exam} texts={T} task={task} />,
      ...task.turns.map((t) => (
        <div key={t.key} className="card">
          <div className="exam-line exam-partner">
            <p className="small">{T.partner}</p>
            <Spoken text={t.partner} language={exam.target} />
            <p className="small muted">{TT?.turns[t.key]?.partner}</p>
          </div>
          <div className="exam-line exam-you">
            <p className="small">{T.you}</p>
            <Spoken text={t.answer} language={exam.target} />
            <p className="small muted">{TT?.turns[t.key]?.answer}</p>
          </div>
        </div>
      )),
    ];
    return <Steps steps={steps} doneLabel={`🎤 ${dict.exam.practiseMine}`} onDone={() => setStep("practise")} onStep={stopSpeaking} />;
  }

  if (step === "done") {
    return (
      <>
        <p className="card exam-end"><span aria-hidden>🎉</span>{dict.exam.planDone}</p>
        <ActionBar>
          <button type="button" className="wizard-back" onClick={next}>{dict.wizard.next}</button>
          <button type="button" className="primary action-main" onClick={() => setStep("exam")}>
            🎓 {dict.exam.examMode}
          </button>
        </ActionBar>
      </>
    );
  }

  return (
    <>
      <Sheet exam={exam} texts={T} task={task} />
      <StartBar done={done.has(doneId(part.key, task.key))} onExam={() => setStep("exam")} onLearn={() => setStep("model")} />
    </>
  );
}
