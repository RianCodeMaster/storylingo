"use client";

import { useEffect, useState } from "react";
import { type Exam, type PlanPart, type PlanTask, type PlanTexts } from "@/lib/exam";
import { useI18n } from "@/lib/i18n";
import { speak, stopSpeaking } from "@/lib/speech";
import PlanExam, { Sheet } from "./PlanExam";
import Shadowing from "./Shadowing";
import { Spoken } from "./takes";

type Step = "start" | "exam" | "model" | "practise" | "done";

/**
 * Exam part "plan something together" (DTZ Sprechen Teil 3, docs/dtz.md). First the toolbox: phrases per thing one
 * does in such a conversation (propose, say yes, say no with a reason, ask, decide). Per task the sheet that lies
 * on the table in the exam, then exam mode with the app as partner (PlanExam), or the model conversation to listen
 * to and practise one's own lines sentence by sentence.
 */
export default function PlanTalk({ exam, part }: { exam: Exam; part: PlanPart }) {
  const { dict, edition } = useI18n();
  const T = exam.texts[edition.base].parts[part.key] as PlanTexts;
  const [task, setTask] = useState<PlanTask | null>(null);
  const [step, setStep] = useState<Step>("start");

  useEffect(() => stopSpeaking, []);

  function open(t: PlanTask | null) {
    stopSpeaking();
    setTask(t);
    setStep("start");
  }

  if (task && step === "practise") {
    return (
      <Shadowing
        lines={task.turns.map((t) => ({ text: t.answer, start: 0, end: 0, audioUrl: null }))}
        lang={exam.target}
        onDone={() => setStep("done")}
      />
    );
  }
  if (task && step === "exam") {
    return <PlanExam exam={exam} part={part} texts={T} task={task} onModel={() => setStep("model")} onBack={() => open(null)} />;
  }

  return (
    <>
      <h2>{T.title}</h2>
      <p className="muted">{T.intro}</p>
      <Toolbox part={part} texts={T} />

      {!task && (
        <>
          <strong>{dict.exam.chooseTask}</strong>
          <nav className="tiles">
            {part.tasks.map((t) => (
              <button key={t.key} className="tile" onClick={() => open(t)}>
                <span className="tile-icon">🗓️</span>
                <strong>{T.tasks[t.key]?.title ?? t.key}</strong>
              </button>
            ))}
          </nav>
        </>
      )}

      {task && (
        <>
          <Sheet exam={exam} texts={T} task={task} />
          {step === "start" && (
            <>
              <button className="primary" onClick={() => setStep("exam")}>
                🎓 {dict.exam.examMode} <span className="arrow">→</span>
              </button>
              <button onClick={() => setStep("model")}>{dict.exam.showConversation}</button>
            </>
          )}
          {(step === "model" || step === "done") && (
            <Conversation exam={exam} texts={T} task={task} done={step === "done"} onPractise={() => setStep("practise")} />
          )}
          <button onClick={() => open(null)}>← {dict.exam.otherTask}</button>
        </>
      )}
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

/** The model conversation: the partner's lines and the learner's, each with its meaning and voice. */
function Conversation({
  exam, texts, task, done, onPractise,
}: {
  exam: Exam;
  texts: PlanTexts;
  task: PlanTask;
  done: boolean;
  onPractise: () => void;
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
    </>
  );
}
