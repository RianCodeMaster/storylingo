"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { type Exam, examHref, type PlanPart, type PlanTask, type PlanTexts } from "@/lib/exam";
import { useI18n } from "@/lib/i18n";
import { speak, stopSpeaking } from "@/lib/speech";
import ModeChoice from "./ModeChoice";
import PlanExam, { Sheet } from "./PlanExam";
import Shadowing from "./Shadowing";
import { Spoken } from "./takes";

type Step = "start" | "exam" | "model" | "practise" | "done";

/**
 * Exam part "plan something together" (DTZ Sprechen Teil 3, docs/dtz.md), in two pages. The part's page (PlanList):
 * the intro, the toolbox of phrases per function (folded) and the tasks to choose from. A task's page (PlanItem): the
 * sheet that lies on the table in the exam, then exam mode with the app as partner (PlanExam) or learning with the
 * model conversation and practising one's own lines.
 */
export function PlanList({ exam, part }: { exam: Exam; part: PlanPart }) {
  const { dict, edition, home } = useI18n();
  const T = exam.texts[edition.base].parts[part.key] as PlanTexts;
  return (
    <>
      <p className="muted">{T.intro}</p>
      <Toolbox part={part} texts={T} />
      <h2>{dict.exam.chooseTask}</h2>
      <nav className="tiles">
        {part.tasks.map((t) => (
          <Link key={t.key} href={examHref(home, exam.id, part.key, t.key)} className="tile">
            <span className="tile-icon">🗓️</span>
            <strong>{T.tasks[t.key]?.title ?? t.key}</strong>
          </Link>
        ))}
      </nav>
    </>
  );
}

/** The phrases per function: the same for every task, so worth learning first. */
function Toolbox({ part, texts }: { part: PlanPart; texts: PlanTexts }) {
  return (
    <details className="card">
      <summary>
        <strong>{texts.toolbox}</strong>
      </summary>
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
    </details>
  );
}

export function PlanItem({ exam, part, task }: { exam: Exam; part: PlanPart; task: PlanTask }) {
  const { edition, home } = useI18n();
  const router = useRouter();
  const T = exam.texts[edition.base].parts[part.key] as PlanTexts;
  const [step, setStep] = useState<Step>("start");
  const back = () => router.push(examHref(home, exam.id, part.key));

  useEffect(() => stopSpeaking, []);

  if (step === "practise") {
    return (
      <Shadowing
        lines={task.turns.map((t) => ({ text: t.answer, start: 0, end: 0, audioUrl: null }))}
        lang={exam.target}
        onDone={() => setStep("done")}
      />
    );
  }
  if (step === "exam") {
    return <PlanExam exam={exam} part={part} texts={T} task={task} onModel={() => setStep("model")} onBack={back} />;
  }

  return (
    <>
      <Sheet exam={exam} texts={T} task={task} />
      {step === "start" && <ModeChoice onExam={() => setStep("exam")} onLearn={() => setStep("model")} />}
      {(step === "model" || step === "done") && (
        <Conversation
          exam={exam}
          texts={T}
          task={task}
          done={step === "done"}
          onPractise={() => setStep("practise")}
          onExam={() => setStep("exam")}
        />
      )}
    </>
  );
}

/** The model conversation: the partner's lines and the learner's, each with its meaning and voice. */
function Conversation({
  exam, texts, task, done, onPractise, onExam,
}: {
  exam: Exam;
  texts: PlanTexts;
  task: PlanTask;
  done: boolean;
  onPractise: () => void;
  onExam: () => void;
}) {
  const { dict } = useI18n();
  const T = texts.tasks[task.key];
  const lines = task.turns.flatMap((t) => [t.partner, t.answer]);

  function hearAll(i = 0) {
    if (i >= lines.length) return;
    speak(lines[i], exam.target, "story", () => hearAll(i + 1));
  }

  return (
    <>
      {done && <p className="card nudge">🎉 {dict.exam.planDone}</p>}
      <div className="card">
        <strong>{dict.exam.showConversation}</strong>
        {task.turns.map((t) => (
          <div key={t.key}>
            <div className="exam-line exam-partner">
              <p className="small">{texts.partner}</p>
              <Spoken text={t.partner} language={exam.target} />
              <p className="small muted">{T?.turns[t.key]?.partner}</p>
            </div>
            <div className="exam-line exam-you">
              <p className="small">{texts.you}</p>
              <Spoken text={t.answer} language={exam.target} />
              <p className="small muted">{T?.turns[t.key]?.answer}</p>
            </div>
          </div>
        ))}
      </div>
      <button className="primary" onClick={onPractise}>
        🎤 {dict.exam.practiseMine} <span className="arrow">→</span>
      </button>
      <button onClick={() => hearAll()}>🔊 {dict.exam.hearConversation}</button>
      <button onClick={onExam}>🎓 {dict.exam.examMode}</button>
    </>
  );
}
